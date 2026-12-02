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

  const usersRepository: any = {
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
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

  const stellarSubmission: any = {
    approveSubmission: jest.fn(),
  };

  const payoutsService: any = {
    createPayout: jest.fn(),
  };

  const service = new GithubBountyService(
    bountyRepository,
    deliveryRepository,
    usersRepository,
    configService,
    githubApi,
    stellarSubmission,
    payoutsService,
  );

  return {
    service,
    bountyRepository,
    deliveryRepository,
    usersRepository,
    githubApi,
    stellarSubmission,
    payoutsService,
  };
}

function createQueryBuilderMock(affected: number) {
  return {
    update: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    execute: jest.fn(async () => ({ affected })),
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

  describe('issue #5: release escrow when the linked PR is merged', () => {
    it('releases nothing when the PR is closed without merging', async () => {
      const { service, githubApi, stellarSubmission, payoutsService } =
        createService();

      const result = await service.processWebhook(
        'pull_request',
        'delivery-4',
        {
          action: 'closed',
          pull_request: { number: 21, merged: false, body: 'Closes #5' },
          repository: { full_name: REPO },
        },
      );

      expect(result.status).toBe('ignored');
      expect(githubApi.findClosingIssueNumbers).not.toHaveBeenCalled();
      expect(stellarSubmission.approveSubmission).not.toHaveBeenCalled();
      expect(payoutsService.createPayout).not.toHaveBeenCalled();
    });

    it('does not pay an unfunded bounty', async () => {
      const { service, bountyRepository, githubApi, payoutsService } =
        createService();
      githubApi.findClosingIssueNumbers.mockResolvedValue([5]);
      bountyRepository.findOne.mockResolvedValue({
        id: 'b1',
        repoFullName: REPO,
        issueNumber: 5,
        status: GithubBountyStatus.UNFUNDED,
      });

      const result = await service.processWebhook(
        'pull_request',
        'delivery-5',
        {
          action: 'closed',
          pull_request: { number: 21, merged: true, body: 'Closes #5' },
          repository: { full_name: REPO },
        },
      );

      expect(result.data).toEqual({
        releases: [{ issueNumber: 5, status: 'unfunded' }],
      });
      expect(payoutsService.createPayout).not.toHaveBeenCalled();
    });

    it('approves and queues a payout for a funded bounty', async () => {
      const {
        service,
        bountyRepository,
        usersRepository,
        githubApi,
        stellarSubmission,
        payoutsService,
      } = createService();

      githubApi.findClosingIssueNumbers.mockResolvedValue([5]);
      bountyRepository.findOne.mockResolvedValue({
        id: 'b1',
        repoFullName: REPO,
        issueNumber: 5,
        status: GithubBountyStatus.FUNDED,
        rewardAmount: '50',
        rewardAsset: 'USDC',
        contractTaskId: 'ghb123',
      });
      bountyRepository.createQueryBuilder.mockReturnValue(
        createQueryBuilderMock(1),
      );
      usersRepository.findOne.mockResolvedValue({
        id: 'user-1',
        stellarAddress: 'GABC',
      });
      stellarSubmission.approveSubmission.mockResolvedValue({
        transactionHash: 'tx-approval',
        ledger: 10,
        success: true,
      });
      payoutsService.createPayout.mockResolvedValue({ id: 'payout-1' });

      const result = await service.processWebhook(
        'pull_request',
        'delivery-6',
        {
          action: 'closed',
          pull_request: {
            number: 21,
            merged: true,
            body: 'Closes #5',
            user: { login: 'contributor', id: 42 },
          },
          repository: { full_name: REPO },
        },
      );

      expect(stellarSubmission.approveSubmission).toHaveBeenCalledWith(
        'ghb123',
        'GABC',
        'GVERIFIER',
      );
      expect(payoutsService.createPayout).toHaveBeenCalledWith(
        expect.objectContaining({
          stellarAddress: 'GABC',
          amount: 50,
          asset: 'USDC',
        }),
      );
      expect(bountyRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: GithubBountyStatus.RELEASED,
          payoutId: 'payout-1',
          approvalTransactionHash: 'tx-approval',
        }),
      );
      expect(result.status).toBe('processed');
      expect(githubApi.commentOnIssue).toHaveBeenCalledWith(
        REPO,
        21,
        expect.stringContaining('bounty paid'),
      );
    });

    it('never pays twice when the atomic release claim is lost', async () => {
      const {
        service,
        bountyRepository,
        usersRepository,
        githubApi,
        stellarSubmission,
        payoutsService,
      } = createService();

      githubApi.findClosingIssueNumbers.mockResolvedValue([5]);
      bountyRepository.findOne.mockResolvedValue({
        id: 'b1',
        repoFullName: REPO,
        issueNumber: 5,
        status: GithubBountyStatus.FUNDED,
        rewardAmount: '50',
        rewardAsset: 'USDC',
        contractTaskId: 'ghb123',
      });
      bountyRepository.createQueryBuilder.mockReturnValue(
        createQueryBuilderMock(0),
      );
      usersRepository.findOne.mockResolvedValue({
        id: 'user-1',
        stellarAddress: 'GABC',
      });

      const result = await service.processWebhook(
        'pull_request',
        'delivery-7',
        {
          action: 'closed',
          pull_request: {
            number: 21,
            merged: true,
            body: 'Closes #5',
            user: { login: 'contributor', id: 42 },
          },
          repository: { full_name: REPO },
        },
      );

      expect(result.data).toEqual({
        releases: [{ issueNumber: 5, status: 'already-claimed' }],
      });
      expect(stellarSubmission.approveSubmission).not.toHaveBeenCalled();
      expect(payoutsService.createPayout).not.toHaveBeenCalled();
    });

    it('acknowledges a replayed delivery without running it again', async () => {
      const { service, deliveryRepository, payoutsService } = createService();
      deliveryRepository.findOne.mockResolvedValue({ id: 'delivery-1' });

      const result = await service.processWebhook(
        'pull_request',
        'delivery-8',
        {
          action: 'closed',
          pull_request: { number: 21, merged: true, body: 'Closes #5' },
          repository: { full_name: REPO },
        },
      );

      expect(result.status).toBe('duplicate');
      expect(payoutsService.createPayout).not.toHaveBeenCalled();
    });
  });
});
