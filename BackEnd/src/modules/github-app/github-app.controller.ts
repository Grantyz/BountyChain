import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Patch,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { GitHubAppService } from './github-app.service';
import { GitHubBounty } from './entities/github-bounty.entity';

interface IssueContext {
  repositoryOwner: string;
  repositoryName: string;
  issueNumber: number;
}

@Controller('webhooks/github-app')
export class GitHubAppController {
  private readonly logger = new Logger(GitHubAppController.name);

  constructor(private readonly githubAppService: GitHubAppService) {}

  @Post('issues')
  async handleIssues(@Body() payload: any): Promise<{ received: boolean }> {
    try {
      await this.githubAppService.handleIssuesWebhook(payload);
    } catch (err) {
      this.logger.error('Failed to process issues webhook', err.stack);
    }
    return { received: true };
  }

  @Post('issue-comment')
  async handleIssueComment(@Body() payload: any): Promise<{ received: boolean }> {
    try {
      await this.githubAppService.handleIssueCommentWebhook(payload);
    } catch (err) {
      this.logger.error('Failed to process issue comment webhook', err.stack);
    }
    return { received: true };
  }

  @Post('pull-request')
  async handlePullRequest(@Body() payload: any): Promise<{ received: boolean }> {
    try {
      await this.githubAppService.handlePullRequestWebhook(payload);
    } catch (err) {
      this.logger.error('Failed to process pull request webhook', err.stack);
    }
    return { received: true };
  }

  @Get('bounties/:owner/:repo/issues/:issueNumber')
  async getBountyByIssue(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Param('issueNumber') issueNumber: string,
  ): Promise<GitHubBounty | null> {
    const bounty = await this.githubAppService.getBountyByIssue({
      repositoryOwner: owner,
      repositoryName: repo,
      issueNumber: parseInt(issueNumber, 10),
    });
    if (!bounty) throw new BadRequestException('No bounty found for this issue');
    return bounty;
  }

  @Patch('bounties/:id/fund')
  async markFunded(
    @Param('id') id: string,
    @Body('txHash') txHash: string,
  ): Promise<GitHubBounty> {
    if (!txHash) throw new BadRequestException('txHash is required');
    return this.githubAppService.markFunded(id, txHash);
  }
}
