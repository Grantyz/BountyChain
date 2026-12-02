import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createHash } from 'crypto';
import {
  GithubBounty,
  GithubBountySource,
  GithubBountyStatus,
} from './entities/github-bounty.entity';
import {
  GithubWebhookDelivery,
  GithubWebhookDeliveryStatus,
} from './entities/github-webhook-delivery.entity';
import { GithubApiService } from './github-api.service';
import {
  ParsedBountyTrigger,
  parseBountyCommand,
  parseBountyLabel,
} from './bounty-command.parser';

export interface GithubWebhookResult {
  status: 'processed' | 'ignored' | 'duplicate';
  event?: string;
  action?: string;
  reason?: string;
  data?: unknown;
}

interface GithubRepositoryPayload {
  full_name?: string;
  html_url?: string;
}

interface GithubIssuePayload {
  number?: number;
  title?: string;
  html_url?: string;
  body?: string | null;
  user?: { login?: string; id?: number };
  pull_request?: unknown;
}

interface GithubWebhookPayload {
  action?: string;
  issue?: GithubIssuePayload;
  comment?: { body?: string; user?: { login?: string; type?: string } };
  label?: { name?: string };
  repository?: GithubRepositoryPayload;
  sender?: { login?: string; type?: string };
}

@Injectable()
export class GithubBountyService {
  private readonly logger = new Logger(GithubBountyService.name);

  constructor(
    @InjectRepository(GithubBounty)
    private readonly bountyRepository: Repository<GithubBounty>,
    @InjectRepository(GithubWebhookDelivery)
    private readonly deliveryRepository: Repository<GithubWebhookDelivery>,
    private readonly configService: ConfigService,
    private readonly githubApi: GithubApiService,
  ) {}

  /**
   * Entry point for a verified GitHub delivery.
   *
   * The delivery ID is recorded before dispatch so a replayed webhook is
   * acknowledged without re-running side effects.
   */
  async processWebhook(
    eventType: string,
    deliveryId: string,
    payload: GithubWebhookPayload,
  ): Promise<GithubWebhookResult> {
    const alreadySeen = await this.deliveryRepository.findOne({
      where: { deliveryId },
    });
    if (alreadySeen) {
      this.logger.log(`Ignoring replayed GitHub delivery ${deliveryId}`);
      return { status: 'duplicate', event: eventType };
    }

    const delivery = this.deliveryRepository.create({
      deliveryId,
      eventType,
      status: GithubWebhookDeliveryStatus.PROCESSING,
    });

    try {
      await this.deliveryRepository.save(delivery);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        return { status: 'duplicate', event: eventType };
      }
      throw error;
    }

    try {
      const result = await this.dispatch(eventType, payload);
      delivery.status = GithubWebhookDeliveryStatus.PROCESSED;
      await this.deliveryRepository.save(delivery);
      return result;
    } catch (error) {
      // Remove the marker so GitHub's automatic retry is accepted. Release
      // idempotency is enforced separately at the bounty level.
      await this.deliveryRepository.delete({ deliveryId });
      throw error;
    }
  }

  private async dispatch(
    eventType: string,
    payload: GithubWebhookPayload,
  ): Promise<GithubWebhookResult> {
    switch (eventType.toLowerCase()) {
      case 'issues':
        return this.handleIssuesEvent(payload);
      case 'issue_comment':
        return this.handleIssueCommentEvent(payload);
      case 'pull_request':
        return {
          status: 'ignored',
          event: eventType,
          reason: 'Pull request events are handled by the escrow release flow',
        };
      default:
        return {
          status: 'ignored',
          event: eventType,
          reason: `Unsupported event type: ${eventType}`,
        };
    }
  }

  /** Issue #4: `bounty:<amount>-<asset>` label added to an issue. */
  private async handleIssuesEvent(
    payload: GithubWebhookPayload,
  ): Promise<GithubWebhookResult> {
    if (payload.action !== 'labeled') {
      return {
        status: 'ignored',
        event: 'issues',
        action: payload.action,
      };
    }

    const parsed = parseBountyLabel(payload.label?.name);
    if (!parsed) {
      return {
        status: 'ignored',
        event: 'issues',
        action: payload.action,
        reason: 'Label is not a bounty label',
      };
    }

    return this.createOrUpdateBounty(payload, parsed, GithubBountySource.LABEL);
  }

  /** Issue #4: `/bounty <amount> <asset>` comment on an issue. */
  private async handleIssueCommentEvent(
    payload: GithubWebhookPayload,
  ): Promise<GithubWebhookResult> {
    if (payload.action !== 'created') {
      return {
        status: 'ignored',
        event: 'issue_comment',
        action: payload.action,
      };
    }

    if (this.isBot(payload)) {
      return {
        status: 'ignored',
        event: 'issue_comment',
        reason: 'Comment authored by a bot',
      };
    }

    const parsed = parseBountyCommand(payload.comment?.body);
    if (!parsed) {
      return {
        status: 'ignored',
        event: 'issue_comment',
        reason: 'Comment does not contain a bounty command',
      };
    }

    return this.createOrUpdateBounty(
      payload,
      parsed,
      GithubBountySource.COMMAND,
    );
  }

  private async createOrUpdateBounty(
    payload: GithubWebhookPayload,
    parsed: ParsedBountyTrigger,
    source: GithubBountySource,
  ): Promise<GithubWebhookResult> {
    const repoFullName = payload.repository?.full_name;
    const issue = payload.issue;

    if (!repoFullName || !issue?.number) {
      return {
        status: 'ignored',
        reason: 'Missing repository or issue in payload',
      };
    }

    if (issue.pull_request) {
      return {
        status: 'ignored',
        reason: 'Bounty labels are not supported on pull requests',
      };
    }

    const existing = await this.bountyRepository.findOne({
      where: { repoFullName, issueNumber: issue.number },
    });

    if (existing) {
      if (existing.status === GithubBountyStatus.UNFUNDED) {
        existing.rewardAmount = parsed.amount;
        existing.rewardAsset = parsed.asset;
        existing.source = source;
        existing.fundingUrl = this.buildFundingUrl(existing);
        await this.bountyRepository.save(existing);
        await this.commentOnIssue(
          repoFullName,
          issue.number,
          this.buildBountyComment(existing, 'updated'),
        );
        return {
          status: 'processed',
          event:
            source === GithubBountySource.LABEL ? 'issues' : 'issue_comment',
          data: { bountyId: existing.id, updated: true },
        };
      }

      await this.commentOnIssue(
        repoFullName,
        issue.number,
        this.buildBountyComment(existing, 'already-exists'),
      );
      return {
        status: 'ignored',
        reason: `Bounty for issue #${issue.number} is already ${existing.status}`,
      };
    }

    const bounty = this.bountyRepository.create({
      repoFullName,
      issueNumber: issue.number,
      issueTitle: issue.title ?? `Issue #${issue.number}`,
      issueUrl:
        issue.html_url ??
        `https://github.com/${repoFullName}/issues/${issue.number}`,
      maintainerLogin: payload.sender?.login ?? issue.user?.login ?? null,
      contractTaskId: buildContractTaskId(repoFullName, issue.number),
      rewardAmount: parsed.amount,
      rewardAsset: parsed.asset,
      status: GithubBountyStatus.UNFUNDED,
      source,
    });
    bounty.fundingUrl = this.buildFundingUrl(bounty);

    let saved: GithubBounty;
    try {
      saved = await this.bountyRepository.save(bounty);
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        const raced = await this.bountyRepository.findOne({
          where: { repoFullName, issueNumber: issue.number },
        });
        return {
          status: 'ignored',
          reason: raced
            ? `Bounty for issue #${issue.number} was created concurrently`
            : 'Bounty already exists',
        };
      }
      throw error;
    }

    // The bot comment is what marks the bounty as unfunded on the issue.
    await this.commentOnIssue(
      repoFullName,
      issue.number,
      this.buildBountyComment(saved, 'created'),
    );

    this.logger.log(
      `Created ${saved.rewardAmount} ${saved.rewardAsset} bounty for ${repoFullName}#${issue.number}`,
    );

    return {
      status: 'processed',
      event: source === GithubBountySource.LABEL ? 'issues' : 'issue_comment',
      data: { bountyId: saved.id, status: saved.status },
    };
  }

  /** Issue #5: release escrow when a PR that closes a bounty issue is merged. */
  /**
   * Records a confirmed escrow deposit for a bounty created from GitHub. The
   * funding flow calls this once the maintainer's wallet has submitted the
   * Soroban escrow deposit transaction. Repeated calls are idempotent.
   */
  async markBountyFunded(
    bountyId: string,
    escrowTransactionHash: string,
  ): Promise<GithubBounty> {
    const bounty = await this.bountyRepository.findOne({
      where: { id: bountyId },
    });

    if (!bounty) {
      throw new NotFoundException(`GitHub bounty ${bountyId} not found`);
    }

    if (bounty.status !== GithubBountyStatus.UNFUNDED) {
      return bounty;
    }

    bounty.status = GithubBountyStatus.FUNDED;
    bounty.escrowTransactionHash = escrowTransactionHash;
    bounty.fundedAt = new Date();
    return this.bountyRepository.save(bounty);
  }

  private buildFundingUrl(bounty: GithubBounty): string {
    const baseUrl =
      this.configService.get<string>('BOUNTY_FUNDING_BASE_URL') ||
      this.configService.get<string>('APP_URL') ||
      'http://localhost:3000';
    return `${baseUrl.replace(/\/$/, '')}/bounties/github/${bounty.id}/fund`;
  }

  private buildBountyComment(
    bounty: GithubBounty,
    variant: 'created' | 'updated' | 'already-exists',
  ): string {
    const heading =
      variant === 'created'
        ? '### BountyChain bounty created'
        : variant === 'updated'
          ? '### BountyChain bounty updated'
          : '### BountyChain bounty';

    const statusLine =
      bounty.status === GithubBountyStatus.UNFUNDED
        ? '⏳ **Unfunded** — the reward is not escrowed yet, so it will not be paid out on merge.'
        : `✅ **${bounty.status}**`;

    const fundingLine =
      bounty.status === GithubBountyStatus.UNFUNDED
        ? `[Fund this bounty](${bounty.fundingUrl}) to lock the reward in escrow.`
        : 'The escrowed reward will be released automatically when a pull request that closes this issue is merged.';

    return `${heading}

- **Amount:** ${bounty.rewardAmount} ${bounty.rewardAsset}
- **Status:** ${statusLine}
- **Contract task:** \`${bounty.contractTaskId}\`

${fundingLine}`;
  }

  private async commentOnIssue(
    repoFullName: string,
    issueNumber: number,
    body: string,
  ): Promise<void> {
    try {
      await this.githubApi.commentOnIssue(repoFullName, issueNumber, body);
    } catch (error) {
      // A missing comment must not roll back a bounty or payout that already
      // happened on-chain; log it for operators instead.
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Could not comment on ${repoFullName}#${issueNumber}: ${message}`,
      );
    }
  }

  private isBot(payload: GithubWebhookPayload): boolean {
    const sender = payload.sender ?? payload.comment?.user;
    return (
      sender?.type === 'Bot' ||
      (sender?.login ?? '').toLowerCase().endsWith('[bot]')
    );
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === '23505'
    );
  }
}

/** `ghb` + a stable hash keeps the Soroban Symbol under the 32-char limit. */
export function buildContractTaskId(
  repoFullName: string,
  issueNumber: number,
): string {
  const digest = createHash('sha256')
    .update(`${repoFullName}#${issueNumber}`)
    .digest('hex')
    .slice(0, 20);
  return `ghb${digest}`;
}
