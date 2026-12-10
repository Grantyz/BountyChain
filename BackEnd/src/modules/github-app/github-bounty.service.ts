import {
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { createHash } from 'crypto';
import { Keypair } from 'stellar-sdk';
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
import { User } from '../users/entities/user.entity';
import { StellarSubmissionService } from '../stellar/stellar-submission.service';
import { PayoutsService } from '../payouts/payouts.service';
import { PayoutType } from '../payouts/entities/payout.entity';
import { CoAuthorRewardsService } from '../payouts/services/co-author-rewards.service';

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
  pull_request?: {
    number?: number;
    body?: string | null;
    merged?: boolean;
    merge_commit_sha?: string | null;
    user?: { login?: string; id?: number };
  };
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
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly configService: ConfigService,
    private readonly githubApi: GithubApiService,
    private readonly stellarSubmission: StellarSubmissionService,
    private readonly payoutsService: PayoutsService,
    @Optional()
    private readonly coAuthorRewards?: CoAuthorRewardsService,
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
        return this.handlePullRequestEvent(payload);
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
  private async handlePullRequestEvent(
    payload: GithubWebhookPayload,
  ): Promise<GithubWebhookResult> {
    if (payload.action !== 'closed') {
      return {
        status: 'ignored',
        event: 'pull_request',
        action: payload.action,
      };
    }

    const pullRequest = payload.pull_request;
    const repoFullName = payload.repository?.full_name;

    // A PR closed without merging must never release funds.
    if (!pullRequest?.merged) {
      return {
        status: 'ignored',
        event: 'pull_request',
        action: payload.action,
        reason: 'Pull request was closed without being merged',
      };
    }

    if (!repoFullName || !pullRequest.number) {
      return {
        status: 'ignored',
        reason: 'Missing repository or pull request number',
      };
    }

    const closingIssues = await this.githubApi.findClosingIssueNumbers(
      repoFullName,
      pullRequest.number,
      pullRequest.body,
    );

    if (closingIssues.length === 0) {
      return {
        status: 'ignored',
        event: 'pull_request',
        reason: 'Merged pull request does not close any issue',
      };
    }

    const releases = [];
    for (const issueNumber of closingIssues) {
      releases.push(
        await this.releaseBounty({
          repoFullName,
          issueNumber,
          prNumber: pullRequest.number,
          authorLogin: pullRequest.user?.login,
          authorGithubId: pullRequest.user?.id,
          mergeCommitSha: pullRequest.merge_commit_sha ?? undefined,
        }),
      );
    }

    return {
      status: 'processed',
      event: 'pull_request',
      action: payload.action,
      data: { releases },
    };
  }

  private async releaseBounty(input: {
    repoFullName: string;
    issueNumber: number;
    prNumber: number;
    authorLogin?: string;
    authorGithubId?: number;
    mergeCommitSha?: string;
  }): Promise<Record<string, unknown>> {
    const { repoFullName, issueNumber, prNumber } = input;

    const bounty = await this.bountyRepository.findOne({
      where: { repoFullName, issueNumber },
    });

    if (!bounty) {
      return { issueNumber, status: 'no-bounty' };
    }

    if (bounty.status === GithubBountyStatus.UNFUNDED) {
      await this.commentOnIssue(
        repoFullName,
        prNumber,
        `### BountyChain: no payout\n\nThe bounty for #${issueNumber} is **unfunded**, so no reward was released when this pull request was merged. The maintainer must fund the escrow first.`,
      );
      return { issueNumber, status: 'unfunded' };
    }

    if (bounty.status === GithubBountyStatus.RELEASED) {
      return { issueNumber, status: 'already-released' };
    }

    if (bounty.status !== GithubBountyStatus.FUNDED) {
      return { issueNumber, status: `not-releasable:${bounty.status}` };
    }

    const contributor = await this.findContributor(
      input.authorLogin,
      input.authorGithubId,
    );

    if (!contributor?.stellarAddress) {
      await this.commentOnIssue(
        repoFullName,
        prNumber,
        `### BountyChain: payout pending\n\nThe bounty for #${issueNumber} is funded, but **@${input.authorLogin ?? 'author'} has no Stellar address linked** to their GitHub account yet. Sign in to BountyChain and link a wallet to receive ${bounty.rewardAmount} ${bounty.rewardAsset}.`,
      );
      return { issueNumber, status: 'no-stellar-address' };
    }

    // Atomic funded -> releasing transition. A replayed webhook (or two
    // delivery IDs for the same merge) can never pass this guard twice.
    const claimed = await this.claimForRelease(bounty.id);
    if (!claimed) {
      return { issueNumber, status: 'already-claimed' };
    }

    try {
      const verification = await this.stellarSubmission.approveSubmission(
        bounty.contractTaskId,
        contributor.stellarAddress,
        this.resolveVerifierAddress(),
      );

      bounty.approvalTransactionHash = verification.transactionHash;

      // Issue #8: a merged PR may have co-authors. Their trailers live on the
      // merge commit, and every co-author with a linked wallet shares the
      // reward. A single linked contributor keeps the existing 1:1 payout.
      const recipients = await this.resolveRewardRecipients(
        input.repoFullName,
        input.mergeCommitSha,
        contributor.stellarAddress,
      );

      const payouts = await this.createReleasePayouts(
        recipients,
        Number(bounty.rewardAmount),
        bounty.rewardAsset,
      );
      const payout = payouts[0];

      bounty.status = GithubBountyStatus.RELEASED;
      bounty.releasedToStellarAddress = contributor.stellarAddress;
      bounty.payoutId = payout.id;
      bounty.releasedByPrNumber = prNumber;
      bounty.releasedAt = new Date();
      bounty.failureReason = null;
      await this.bountyRepository.save(bounty);

      await this.commentOnIssue(
        repoFullName,
        prNumber,
        `### BountyChain: bounty paid\n\nMerged! The escrowed bounty for #${issueNumber} was released.\n\n- **Amount:** ${bounty.rewardAmount} ${bounty.rewardAsset}\n- **${recipients.length > 1 ? 'Recipients (equal split)' : 'Recipient'}:** ${recipients.map((address) => `\`${address}\``).join(', ')}\n- **Approval tx:** \`${verification.transactionHash}\`\n- **Payout:** \`${payout.id}\``,
      );

      this.logger.log(
        `Released bounty ${bounty.id} for ${repoFullName}#${issueNumber} to ${contributor.stellarAddress}`,
      );

      return {
        issueNumber,
        status: 'released',
        transactionHash: verification.transactionHash,
        payoutId: payout.id,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (bounty.approvalTransactionHash) {
        // Funds were committed on-chain; stop retrying so a transient payout
        // error can never result in a double payout.
        bounty.status = GithubBountyStatus.FAILED;
        bounty.failureReason = message;
        await this.bountyRepository.save(bounty);
      } else {
        // Nothing was paid; allow a later retry to start from a clean state.
        bounty.status = GithubBountyStatus.FUNDED;
        await this.bountyRepository.save(bounty);
      }

      this.logger.error(
        `Failed to release bounty ${bounty.id}: ${message}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Resolves the reward recipients for a merged PR: the PR author plus any
   * `Co-authored-by:` trailer emails that belong to users with a linked
   * Stellar wallet. Co-authors without a wallet are skipped and never block
   * the primary contributor's reward.
   */
  private async resolveRewardRecipients(
    repoFullName: string,
    mergeCommitSha: string | undefined,
    primaryAddress: string,
  ): Promise<string[]> {
    const recipients = [primaryAddress];

    if (!mergeCommitSha || !this.coAuthorRewards) {
      return recipients;
    }

    const message = await this.githubApi.getMergeCommitMessage(
      repoFullName,
      mergeCommitSha,
    );
    if (!message) {
      return recipients;
    }

    const coAuthors = this.coAuthorRewards.parseCoAuthors(message);
    for (const coAuthor of coAuthors) {
      const user = await this.usersRepository
        .createQueryBuilder('user')
        .where('user.deletedAt IS NULL')
        .andWhere('user.stellarAddress IS NOT NULL')
        .andWhere('LOWER(user.email) = LOWER(:email)', {
          email: coAuthor.email,
        })
        .getOne();

      if (user?.stellarAddress && !recipients.includes(user.stellarAddress)) {
        recipients.push(user.stellarAddress);
      }
    }

    return recipients;
  }

  /**
   * Creates one payout per recipient. Uses the atomic split-payout path when
   * available and more than one contributor is being paid.
   */
  private async createReleasePayouts(
    recipients: string[],
    amount: number,
    asset: string,
  ): Promise<Array<{ id: string }>> {
    if (recipients.length > 1) {
      const splitPayouts = await this.payoutsService.createSplitPayouts({
        stellarAddresses: recipients,
        amount,
        asset,
        type: PayoutType.QUEST_REWARD,
      });
      return splitPayouts.map((payout) => ({ id: payout.id }));
    }

    const payout = await this.payoutsService.createPayout({
      stellarAddress: recipients[0],
      amount,
      asset,
      type: PayoutType.QUEST_REWARD,
    });
    return [{ id: payout.id }];
  }

  private async claimForRelease(bountyId: string): Promise<boolean> {
    const result = await this.bountyRepository
      .createQueryBuilder()
      .update(GithubBounty)
      .set({ status: GithubBountyStatus.RELEASING })
      .where('id = :id AND status = :status', {
        id: bountyId,
        status: GithubBountyStatus.FUNDED,
      })
      .execute();

    return (result.affected ?? 0) > 0;
  }

  private async findContributor(
    login?: string,
    githubId?: number,
  ): Promise<User | null> {
    if (githubId) {
      const byId = await this.usersRepository.findOne({
        where: { githubId: String(githubId) },
      });
      if (byId?.stellarAddress) {
        return byId;
      }
    }

    if (!login) {
      return null;
    }

    return this.usersRepository
      .createQueryBuilder('user')
      .where('user.deletedAt IS NULL')
      .andWhere('user.stellarAddress IS NOT NULL')
      .andWhere(
        `(LOWER(user.username) = LOWER(:login)
          OR LOWER(user."socialLinks"->>'github') LIKE LOWER(:handle))`,
        {
          login,
          handle: `%${login}%`,
        },
      )
      .getOne();
  }

  private resolveVerifierAddress(): string {
    const configured = this.configService.get<string>(
      'GITHUB_BOUNTY_VERIFIER_ADDRESS',
    );
    if (configured) {
      return configured;
    }

    const secret =
      this.configService.get<string>('STELLAR_ADMIN_SECRET') ||
      this.configService.get<string>('SOROBAN_SECRET_KEY');
    if (!secret) {
      throw new ServiceUnavailableException(
        'No verifier configured; set GITHUB_BOUNTY_VERIFIER_ADDRESS or STELLAR_ADMIN_SECRET',
      );
    }

    return Keypair.fromSecret(secret).publicKey();
  }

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
