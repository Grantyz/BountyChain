import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GitHubBounty } from './entities/github-bounty.entity';
import { BountyParser, ParsedBounty } from './dto/bounty-parsing.dto';

interface CreateBountyData {
  installationId: number;
  repositoryOwner: string;
  repositoryName: string;
  issueNumber: number;
  amount: number;
  asset: string;
}

interface IssueContext {
  repositoryOwner: string;
  repositoryName: string;
  issueNumber: number;
}

@Injectable()
export class GitHubAppService {
  private readonly logger = new Logger(GitHubAppService.name);

  constructor(
    @InjectRepository(GitHubBounty)
    private bountyRepository: Repository<GitHubBounty>,
  ) {}

  parseLabel(label: string): ParsedBounty | null {
    return BountyParser.parseLabel(label);
  }

  parseCommand(comment: string): ParsedBounty | null {
    return BountyParser.parseCommand(comment);
  }

  async handleIssuesWebhook(payload: any): Promise<GitHubBounty | null> {
    const { action, issue, repository, installation, label } = payload;

    if (action !== 'labeled' || !label) return null;

    const parsed = this.parseLabel(label.name);
    if (!parsed) return null;

    return this.createBounty({
      installationId: installation.id,
      repositoryOwner: repository.owner.login,
      repositoryName: repository.name,
      issueNumber: issue.number,
      amount: parsed.amount,
      asset: parsed.asset,
    });
  }

  async handleIssueCommentWebhook(payload: any): Promise<GitHubBounty | null> {
    const { action, issue, comment, repository, installation } = payload;

    if (action !== 'created' || !comment) return null;

    const parsed = this.parseCommand(comment.body);
    if (!parsed) return null;

    return this.createBounty({
      installationId: installation.id,
      repositoryOwner: repository.owner.login,
      repositoryName: repository.name,
      issueNumber: issue.number,
      amount: parsed.amount,
      asset: parsed.asset,
    });
  }

  async handlePullRequestWebhook(payload: any): Promise<void> {
    const { action, pull_request, repository } = payload;

    if (action !== 'closed' || !pull_request?.merged) return;

    const issueNumber = pull_request.number;
    const bounty = await this.bountyRepository.findOne({
      where: {
        repositoryOwner: repository.owner.login,
        repositoryName: repository.name,
        issueNumber,
      },
    });

    if (!bounty) return;

    this.logger.log(
      `PR merged for issue ${repository.owner.login}/${repository.name}#${issueNumber}; bounty ${bounty.id} status=${bounty.status}`,
    );
  }

  private async createBounty(data: CreateBountyData): Promise<GitHubBounty> {
    const existing = await this.bountyRepository.findOne({
      where: {
        repositoryOwner: data.repositoryOwner,
        repositoryName: data.repositoryName,
        issueNumber: data.issueNumber,
      },
    });

    if (existing) {
      this.logger.warn(
        `Bounty already exists for ${data.repositoryOwner}/${data.repositoryName}#${data.issueNumber}`,
      );
      return existing;
    }

    const fundingLink = `/bounties/fund?repo=${encodeURIComponent(data.repositoryOwner + '/' + data.repositoryName)}&issue=${data.issueNumber}&amount=${data.amount}&asset=${encodeURIComponent(data.asset)}`;

    const bounty = this.bountyRepository.create({
      githubInstallationId: data.installationId,
      repositoryOwner: data.repositoryOwner,
      repositoryName: data.repositoryName,
      issueNumber: data.issueNumber,
      questId: '',
      status: 'unfunded',
      amount: data.amount,
      asset: data.asset,
      fundingLink,
    });

    return this.bountyRepository.save(bounty);
  }

  async getBountyByIssue(context: IssueContext): Promise<GitHubBounty | null> {
    return this.bountyRepository.findOne({
      where: {
        repositoryOwner: context.repositoryOwner,
        repositoryName: context.repositoryName,
        issueNumber: context.issueNumber,
      },
    });
  }

  async markFunded(id: string, txHash: string): Promise<GitHubBounty> {
    const bounty = await this.bountyRepository.findOneBy({ id });
    if (!bounty) throw new NotFoundException(`Bounty ${id} not found`);

    bounty.status = 'funded';
    bounty.escrowTransactionHash = txHash;
    return this.bountyRepository.save(bounty);
  }
}
