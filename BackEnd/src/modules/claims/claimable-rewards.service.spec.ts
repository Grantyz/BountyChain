import {
  BadGatewayException,
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Account,
  Keypair,
  Networks,
  Operation,
  Transaction,
} from 'stellar-sdk';
import { Repository } from 'typeorm';
import { GithubLinkService } from '../identity/github-link.service';
import { ClaimableRewardsService } from './claimable-rewards.service';
import {
  ClaimableReward,
  ClaimableRewardStatus,
} from './entities/claimable-reward.entity';

const FUNDER = Keypair.random();
const ESCROW = Keypair.random();
const CLIENT = Keypair.random();
const BALANCE_ID = '00'.repeat(36);

function makeConfigService(
  overrides: Record<string, string | undefined> = {},
): ConfigService {
  const values: Record<string, string | undefined> = {
    SOROBAN_SECRET_KEY: FUNDER.secret(),
    CLAIM_ESCROW_SECRET: ESCROW.secret(),
    CLAIM_RECLAIM_DAYS: '90',
    STELLAR_NETWORK_PASSPHRASE: Networks.TESTNET,
    ...overrides,
  };
  return {
    get: (key: string, fallback?: string) => values[key] ?? fallback,
  } as unknown as ConfigService;
}

function makeReward(overrides: Partial<ClaimableReward> = {}): ClaimableReward {
  return {
    id: 'reward-1',
    githubId: '12345',
    stellarAddress: null,
    amount: '25.0000000',
    asset: 'XLM',
    status: ClaimableRewardStatus.PENDING,
    balanceId: BALANCE_ID,
    funderPublicKey: FUNDER.publicKey(),
    escrowPublicKey: ESCROW.publicKey(),
    deadlineAt: new Date(Date.now() + 86_400_000),
    claimedAt: null,
    transactionHash: null,
    failureReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('ClaimableRewardsService', () => {
  let service: ClaimableRewardsService;
  let repo: {
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let links: { findForAddress: jest.Mock };
  let horizon: {
    loadAccount: jest.Mock;
    submitTransaction: jest.Mock;
    claimableBalances: jest.Mock;
  };
  let balanceById: jest.Mock;

  beforeEach(() => {
    repo = {
      create: jest.fn((value) => value),
      save: jest.fn(async (value) =>
        Array.isArray(value) ? value : { id: 'reward-1', ...value },
      ),
      find: jest.fn().mockResolvedValue([]),
      createQueryBuilder: jest.fn(),
    };
    links = { findForAddress: jest.fn() };
    balanceById = jest.fn().mockResolvedValue({ id: BALANCE_ID });
    const page = {
      claimant: jest.fn().mockReturnThis(),
      sponsor: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      call: jest.fn().mockResolvedValue({ records: [{ id: BALANCE_ID }] }),
    };
    horizon = {
      loadAccount: jest
        .fn()
        .mockResolvedValue(new Account(FUNDER.publicKey(), '1')),
      submitTransaction: jest.fn().mockResolvedValue({ hash: 'tx-hash' }),
      claimableBalances: jest.fn(() => ({
        claimableBalance: () => ({ call: balanceById }),
        ...page,
      })),
    };

    service = new ClaimableRewardsService(
      makeConfigService(),
      repo as unknown as Repository<ClaimableReward>,
      links as unknown as GithubLinkService,
    );
    Object.assign(service, { horizon });
  });

  describe('createReward', () => {
    it('escrows the reward with escrow and post-deadline funder claimants', async () => {
      const reward = await service.createReward({
        githubId: '12345',
        amount: 25,
      });

      expect(reward.status).toBe(ClaimableRewardStatus.PENDING);
      expect(reward.amount).toBe('25.0000000');
      expect(reward.balanceId).toBe(BALANCE_ID);
      expect(reward.escrowPublicKey).toBe(ESCROW.publicKey());
      expect(reward.funderPublicKey).toBe(FUNDER.publicKey());
      expect(reward.transactionHash).toBe('tx-hash');
      const days = (reward.deadlineAt.getTime() - Date.now()) / 86_400_000;
      expect(days).toBeGreaterThan(89);
      expect(days).toBeLessThanOrEqual(90);

      const transaction = horizon.submitTransaction.mock
        .calls[0][0] as Transaction;
      const operation = transaction
        .operations[0] as Operation.CreateClaimableBalance;
      const claimants = operation.claimants;
      expect(claimants).toHaveLength(2);
      expect(claimants[0].destination).toBe(ESCROW.publicKey());
      expect(claimants[0].predicate.switch().name).toBe(
        'claimPredicateUnconditional',
      );
      expect(claimants[1].destination).toBe(FUNDER.publicKey());
      expect(claimants[1].predicate.switch().name).toBe('claimPredicateNot');
    });

    it('requires an escrow secret', async () => {
      const unconfigured = new ClaimableRewardsService(
        makeConfigService({ CLAIM_ESCROW_SECRET: undefined }),
        repo as unknown as Repository<ClaimableReward>,
        links as unknown as GithubLinkService,
      );
      Object.assign(unconfigured, { horizon });

      await expect(
        unconfigured.createReward({ githubId: '1', amount: 1 }),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);
      expect(horizon.submitTransaction).not.toHaveBeenCalled();
    });
  });

  describe('claimForAddress', () => {
    it('claims the balance and forwards it to the linked wallet', async () => {
      links.findForAddress.mockResolvedValue({ githubId: '12345' });
      repo.find.mockResolvedValue([makeReward()]);
      horizon.loadAccount.mockResolvedValue(
        new Account(ESCROW.publicKey(), '1'),
      );

      const result = await service.claimForAddress(CLIENT.publicKey());

      expect(result.claimed).toHaveLength(1);
      expect(result.claimed[0].status).toBe(ClaimableRewardStatus.CLAIMED);
      expect(result.claimed[0].stellarAddress).toBe(CLIENT.publicKey());
      expect(result.claimed[0].claimedAt).toBeInstanceOf(Date);

      const transaction = horizon.submitTransaction.mock
        .calls[0][0] as Transaction;
      expect(transaction.source).toBe(ESCROW.publicKey());
      expect(transaction.operations).toHaveLength(2);
      const [claim, payment] = transaction.operations as [
        Operation.ClaimClaimableBalance,
        Operation.Payment,
      ];
      expect(claim.type).toBe('claimClaimableBalance');
      expect(payment.type).toBe('payment');
      expect(payment.destination).toBe(CLIENT.publicKey());
      expect(payment.amount).toBe('25.0000000');
    });

    it('refuses to claim without a verified GitHub link', async () => {
      links.findForAddress.mockResolvedValue(null);

      await expect(
        service.claimForAddress(CLIENT.publicKey()),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('skips rewards whose balance has already been taken', async () => {
      links.findForAddress.mockResolvedValue({ githubId: '12345' });
      const reward = makeReward();
      repo.find.mockResolvedValue([reward]);
      balanceById.mockRejectedValue({ response: { status: 404 } });

      const result = await service.claimForAddress(CLIENT.publicKey());

      expect(result.claimed).toHaveLength(0);
      expect(result.skipped).toEqual([
        { id: reward.id, reason: 'Claimable balance no longer exists' },
      ]);
      expect(reward.status).toBe(ClaimableRewardStatus.RECLAIMED);
      expect(horizon.submitTransaction).not.toHaveBeenCalled();
    });

    it('does not mark rewards claimed when the transaction fails', async () => {
      links.findForAddress.mockResolvedValue({ githubId: '12345' });
      const reward = makeReward();
      repo.find.mockResolvedValue([reward]);
      horizon.loadAccount.mockResolvedValue(
        new Account(ESCROW.publicKey(), '1'),
      );
      horizon.submitTransaction.mockRejectedValue(new Error('tx failed'));

      await expect(
        service.claimForAddress(CLIENT.publicKey()),
      ).rejects.toBeInstanceOf(BadGatewayException);
      expect(repo.save).not.toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ status: 'claimed' }),
        ]),
      );
    });
  });

  describe('reclaimExpired', () => {
    it('returns expired rewards to the funder', async () => {
      const expired = makeReward({
        deadlineAt: new Date(Date.now() - 1000),
      });
      const queryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([expired]),
      };
      repo.createQueryBuilder.mockReturnValue(queryBuilder);

      const reclaimed = await service.reclaimExpired();

      expect(reclaimed).toBe(1);
      expect(expired.status).toBe(ClaimableRewardStatus.RECLAIMED);
      const transaction = horizon.submitTransaction.mock
        .calls[0][0] as Transaction;
      expect(transaction.source).toBe(FUNDER.publicKey());
      expect(transaction.operations[0].type).toBe('claimClaimableBalance');
    });
  });
});
