import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PooledHttpClientService } from '../../common/http-client/http-client.service';

interface GithubCommentResponse {
  id: number;
  html_url: string;
}

interface GithubCommitResponse {
  commit?: { message?: string };
}

interface GraphqlClosingIssuesResponse {
  data?: {
    repository?: {
      pullRequest?: {
        closingIssuesReferences?: {
          nodes?: { number: number }[];
        };
      };
    };
  };
  errors?: { message: string }[];
}

/**
 * Minimal GitHub REST + GraphQL client for the GitHub App.
 *
 * Only the calls the bounty lifecycle needs are implemented:
 *   - commenting on an issue or pull request,
 *   - resolving the issues a merged PR closes.
 */
@Injectable()
export class GithubApiService {
  private readonly logger = new Logger(GithubApiService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly httpClient: PooledHttpClientService,
  ) {}

  private get token(): string | undefined {
    return (
      this.configService.get<string>('GITHUB_APP_TOKEN') ||
      this.configService.get<string>('GITHUB_TOKEN') ||
      undefined
    );
  }

  private get apiBaseUrl(): string {
    return (
      this.configService.get<string>('GITHUB_API_URL') ||
      'https://api.github.com'
    );
  }

  /** Posts a bot comment on an issue or pull request. No-ops without a token. */
  async commentOnIssue(
    repoFullName: string,
    issueNumber: number,
    body: string,
  ): Promise<string | null> {
    const token = this.token;
    if (!token) {
      this.logger.warn(
        `GITHUB_APP_TOKEN is not configured; skipping comment on ${repoFullName}#${issueNumber}`,
      );
      return null;
    }

    const [owner, repo] = this.splitRepo(repoFullName);
    const client = this.httpClient.create('medium');

    try {
      const response = await client.post<GithubCommentResponse>(
        `${this.apiBaseUrl}/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
        { body },
        { headers: this.headers(token) },
      );
      return response.data.html_url;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'unknown GitHub API error';
      this.logger.error(
        `Failed to comment on ${repoFullName}#${issueNumber}: ${message}`,
      );
      throw new ServiceUnavailableException(
        `Failed to post GitHub comment: ${message}`,
      );
    }
  }

  /**
   * Fetches the commit message for a merge commit.
   *
   * Used to read `Co-authored-by:` trailers so a merged bounty can be split
   * between its co-authors (#8). Returns `null` when no token is configured or
   * the commit cannot be read, so bounty release never depends on this call.
   */
  async getMergeCommitMessage(
    repoFullName: string,
    commitSha: string,
  ): Promise<string | null> {
    const token = this.token;
    if (!token) {
      return null;
    }

    const [owner, repo] = this.splitRepo(repoFullName);

    try {
      const response = await this.httpClient
        .create('medium')
        .get<GithubCommitResponse>(
          `${this.apiBaseUrl}/repos/${owner}/${repo}/commits/${commitSha}`,
          { headers: this.headers(token) },
        );
      return response.data.commit?.message ?? null;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'unknown GitHub API error';
      this.logger.warn(
        `Failed to read merge commit ${commitSha} for ${repoFullName}: ${message}`,
      );
      return null;
    }
  }

  /**
   * Resolves the issues a PR closes through GitHub's
   * `closingIssuesReferences`, falling back to parsing the PR body when the
   * GraphQL API is unavailable (for example in local development).
   */
  async findClosingIssueNumbers(
    repoFullName: string,
    prNumber: number,
    prBody: string | null | undefined,
  ): Promise<number[]> {
    const token = this.token;

    if (token) {
      const fromApi = await this.fetchClosingIssuesFromApi(
        repoFullName,
        prNumber,
        token,
      );
      if (fromApi) {
        return fromApi;
      }
    }

    return parseClosingIssueNumbers(prBody);
  }

  private async fetchClosingIssuesFromApi(
    repoFullName: string,
    prNumber: number,
    token: string,
  ): Promise<number[] | null> {
    const [owner, name] = this.splitRepo(repoFullName);
    const query = `
      query ClosingIssues($owner: String!, $name: String!, $number: Int!) {
        repository(owner: $owner, name: $name) {
          pullRequest(number: $number) {
            closingIssuesReferences(first: 50) {
              nodes { number }
            }
          }
        }
      }
    `;

    try {
      const response = await this.httpClient
        .create('medium')
        .post<GraphqlClosingIssuesResponse>(
          `${this.apiBaseUrl}/graphql`,
          { query, variables: { owner, name, number: prNumber } },
          { headers: this.headers(token) },
        );

      const nodes =
        response.data.data?.repository?.pullRequest?.closingIssuesReferences
          ?.nodes;
      if (!nodes) {
        return null;
      }

      return nodes.map((node) => node.number).filter(Number.isInteger);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'unknown GitHub API error';
      this.logger.warn(
        `GraphQL closing-issues lookup failed for ${repoFullName}#${prNumber}: ${message}; falling back to PR body`,
      );
      return null;
    }
  }

  private headers(token: string): Record<string, string> {
    return {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'BountyChain-GitHub-App',
    };
  }

  private splitRepo(repoFullName: string): [string, string] {
    const [owner, repo] = repoFullName.split('/');
    if (!owner || !repo) {
      throw new ServiceUnavailableException(
        `Invalid GitHub repository: ${repoFullName}`,
      );
    }
    return [owner, repo];
  }
}

const CLOSING_ISSUE_PATTERN =
  /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s+#(\d+)\b/gi;

/** Extracts issue numbers from `Closes #12`, `fixes #4`, `Resolved: #9`, etc. */
export function parseClosingIssueNumbers(
  body: string | null | undefined,
): number[] {
  if (!body) {
    return [];
  }

  const numbers = new Set<number>();
  for (const match of body.matchAll(CLOSING_ISSUE_PATTERN)) {
    const value = Number.parseInt(match[1], 10);
    if (Number.isInteger(value) && value > 0) {
      numbers.add(value);
    }
  }
  return [...numbers];
}
