import { GithubBountyStatus } from './entities/github-bounty.entity';
import { GithubBountyService } from './github-bounty.service';

const REPO = 'Grantyz/BountyChain';

function createService() {
  const bountyRepository: any = {
    findOne: jest.fn(),
    create: jest.fn((input: any) => ({ ...input, id: 'bounty-1' })),
    save: jest.fn(async (entity: any) => entity),
    createQueryBuilder: jest.fn(),
  };

  const deliveryRepository: any = {
    findOne: jest.fn(),
    create: jest.fn((input: any) => ({ ...input })),
    save: jest.fn(async (entity: any) => entity),
    delete: jest.fn(async () => ({ affected: 1 })),
  };

  const configService: any = {
    get: jest.fn((key: string) => {
      if (key === 'GITHUB_BOUNTY_VERIFIER_ADDRESS') return 'GVERIFIER';
      if (key === 'APP_URL') return 'https://app.bountychain.test';
      return undefined;
    }),
  };

  const githubApi: any = {
    findClosingIssueNumbers: jest.fn(),
    commentOnIssue: jest.fn(async () => 'https://github.com/comment/1'),
  };

  const service = new GithubBountyService(
    bountyRepository,
    deliveryRepository,
    configService,
    githubApi,
  );

  return {
    service,
    bountyRepository,
    deliveryRepository,
    githubApi,
  };
}

describe('GithubBountyService', () => {
  describe('issue #4: fund a bounty by labelling an issue', () => {
    it('creates an unfunded bounty and says so in the bot comment', async () => {
      const { service, bountyRepository, githubApi } = createService();
      bountyRepository.findOne.mockResolvedValue(null);

      const result = await service.processWebhook('issues', 'delivery-1', {
        action: 'labeled',
        label: { name: 'bounty:50-USDC' },
        issue: {
          number: 5,
          title: 'Release escrow automatically',
          html_url: `https://github.com/${REPO}/issues/5`,
        },
        repository: { full_name: REPO },
        sender: { login: 'maintainer' },
      });

      expect(result.status).toBe('processed');
      expect(bountyRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          repoFullName: REPO,
          issueNumber: 5,
          rewardAmount: '50',
          rewardAsset: 'USDC',
          status: GithubBountyStatus.UNFUNDED,
        }),
      );
      expect(githubApi.commentOnIssue).toHaveBeenCalledWith(
        REPO,
        5,
        expect.stringContaining('Unfunded'),
      );
      expect(githubApi.commentOnIssue).toHaveBeenCalledWith(
        REPO,
        5,
        expect.stringContaining('/bounties/github/bounty-1/fund'),
      );
    });

    it('creates a bounty from a /bounty comment', async () => {
      const { service, bountyRepository } = createService();
      bountyRepository.findOne.mockResolvedValue(null);

      const result = await service.processWebhook(
        'issue_comment',
        'delivery-2',
        {
          action: 'created',
          comment: { body: '/bounty 20 XLM', user: { login: 'maintainer' } },
          issue: { number: 6, title: 'Another bounty' },
          repository: { full_name: REPO },
          sender: { login: 'maintainer', type: 'User' },
        },
      );

      expect(result.status).toBe('processed');
      expect(bountyRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ rewardAmount: '20', rewardAsset: 'XLM' }),
      );
    });

    it('marks a bounty funded once its escrow deposit is confirmed', async () => {
      const { service, bountyRepository } = createService();
      const bounty = {
        id: 'bounty-1',
        status: GithubBountyStatus.UNFUNDED,
        escrowTransactionHash: null,
        fundedAt: null,
      };
      bountyRepository.findOne.mockResolvedValue(bounty);

      const funded = await service.markBountyFunded('bounty-1', 'tx-escrow');

      expect(funded.status).toBe(GithubBountyStatus.FUNDED);
      expect(funded.escrowTransactionHash).toBe('tx-escrow');
      expect(funded.fundedAt).toBeInstanceOf(Date);
    });

    it('ignores bot comments', async () => {
      const { service, githubApi } = createService();

      const result = await service.processWebhook(
        'issue_comment',
        'delivery-3',
        {
          action: 'created',
          comment: { body: '/bounty 20 XLM' },
          issue: { number: 6 },
          repository: { full_name: REPO },
          sender: { login: 'bountychain[bot]', type: 'Bot' },
        },
      );

      expect(result.status).toBe('ignored');
      expect(githubApi.commentOnIssue).not.toHaveBeenCalled();
    });
  });
});
