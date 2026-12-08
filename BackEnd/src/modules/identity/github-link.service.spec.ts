import {
  ConflictException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Keypair, Networks, TransactionBuilder, WebAuth } from 'stellar-sdk';
import { Repository } from 'typeorm';
import { GITHUB_PROOF_TYPE, GithubLinkService } from './github-link.service';
import { GithubWalletLink } from './entities/github-wallet-link.entity';
import { UsersService } from '../users/users.service';

const HOME_DOMAIN = 'bountychain.io';
function makeConfigService(
  overrides: Record<string, string | undefined> = {},
): ConfigService {
  const values: Record<string, string | undefined> = {
    SEP10_SERVER_SECRET: Keypair.random().secret(),
    SEP10_HOME_DOMAIN: HOME_DOMAIN,
    SEP10_WEB_AUTH_DOMAIN: HOME_DOMAIN,
    STELLAR_NETWORK_PASSPHRASE: Networks.TESTNET,
    ...overrides,
  };
  return {
    get: (key: string, fallback?: string) => values[key] ?? fallback,
  } as unknown as ConfigService;
}

describe('GithubLinkService', () => {
  let service: GithubLinkService;
  let jwtService: JwtService;
  let repo: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let users: {
    findByAddress: jest.Mock;
    findByGithubId: jest.Mock;
    updateProfile: jest.Mock;
  };
  let serverKeypair: Keypair;
  let clientKeypair: Keypair;

  const proofFor = (githubId = '12345') =>
    service.issueGithubProof({ githubId, username: 'octocat' });

  async function signedChallenge(
    githubProof: string,
    address = clientKeypair.publicKey(),
    signer = clientKeypair,
  ): Promise<string> {
    const { challenge } = await service.buildChallenge({
      githubProof,
      stellarAddress: address,
    });
    const transaction = TransactionBuilder.fromXDR(challenge, Networks.TESTNET);
    transaction.sign(signer);
    return transaction.toXDR();
  }

  beforeEach(() => {
    serverKeypair = Keypair.random();
    clientKeypair = Keypair.random();
    jwtService = new JwtService({ secret: 'test-secret' });
    repo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => ({
        id: 'link-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        ...value,
      })),
    };
    users = {
      findByAddress: jest.fn().mockResolvedValue({
        id: 'user-1',
        username: 'octocat',
        githubId: null,
      }),
      findByGithubId: jest.fn().mockResolvedValue(null),
      updateProfile: jest.fn(),
    };

    service = new GithubLinkService(
      makeConfigService({ SEP10_SERVER_SECRET: serverKeypair.secret() }),
      jwtService,
      repo as unknown as Repository<GithubWalletLink>,
      users as unknown as UsersService,
    );
  });

  describe('GitHub proof', () => {
    it('issues a proof that verifies back to the GitHub account', () => {
      const payload = service.verifyGithubProof(proofFor('99'));

      expect(payload.githubId).toBe('99');
      expect(payload.githubUsername).toBe('octocat');
      expect(payload.typ).toBe(GITHUB_PROOF_TYPE);
    });

    it('rejects a proof signed with another secret', () => {
      const foreign = new JwtService({ secret: 'other' }).sign({
        typ: GITHUB_PROOF_TYPE,
        githubId: '1',
      });

      expect(() => service.verifyGithubProof(foreign)).toThrow(
        UnauthorizedException,
      );
    });

    it('rejects a token with the wrong purpose', () => {
      const token = jwtService.sign({ typ: 'access', githubId: '1' });

      expect(() => service.verifyGithubProof(token)).toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('SEP-10 challenge', () => {
    it('binds the challenge memo to the GitHub account', async () => {
      const { challenge, networkPassphrase } = await service.buildChallenge({
        githubProof: proofFor('12345'),
        stellarAddress: clientKeypair.publicKey(),
      });

      const details = WebAuth.readChallengeTx(
        challenge,
        serverKeypair.publicKey(),
        Networks.TESTNET,
        HOME_DOMAIN,
        HOME_DOMAIN,
      );

      expect(networkPassphrase).toBe(Networks.TESTNET);
      expect(details.clientAccountID).toBe(clientKeypair.publicKey());
      expect(details.memo).toBe('12345');
    });

    it('fails when no signing key is configured', async () => {
      const unconfigured = new GithubLinkService(
        makeConfigService({
          SEP10_SERVER_SECRET: undefined,
          STELLAR_ADMIN_SECRET: undefined,
          SOROBAN_SECRET_KEY: undefined,
        }),
        jwtService,
        repo as unknown as Repository<GithubWalletLink>,
        users as unknown as UsersService,
      );

      await expect(
        unconfigured.buildChallenge({
          githubProof: unconfigured.issueGithubProof({ githubId: '1' }),
          stellarAddress: clientKeypair.publicKey(),
        }),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);
    });
  });

  describe('verifyAndLink', () => {
    it('stores the link when both proofs are valid', async () => {
      const githubProof = proofFor();
      const challenge = await signedChallenge(githubProof);

      const link = await service.verifyAndLink({
        githubProof,
        challenge,
        stellarAddress: clientKeypair.publicKey(),
      });

      expect(link.githubId).toBe('12345');
      expect(link.githubUsername).toBe('octocat');
      expect(link.stellarAddress).toBe(clientKeypair.publicKey());
      expect(link.verifiedAt).toBeInstanceOf(Date);
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          githubId: '12345',
          stellarAddress: clientKeypair.publicKey(),
        }),
      );
      expect(users.updateProfile).toHaveBeenCalledWith(
        clientKeypair.publicKey(),
        expect.objectContaining({ githubId: '12345' }),
      );
    });

    it('rejects a challenge that is not signed by the wallet', async () => {
      const githubProof = proofFor();
      const { challenge } = await service.buildChallenge({
        githubProof,
        stellarAddress: clientKeypair.publicKey(),
      });

      await expect(
        service.verifyAndLink({
          githubProof,
          challenge,
          stellarAddress: clientKeypair.publicKey(),
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('rejects a challenge issued for another GitHub account', async () => {
      const challenge = await signedChallenge(proofFor('12345'));
      const otherProof = proofFor('999');

      await expect(
        service.verifyAndLink({
          githubProof: otherProof,
          challenge,
          stellarAddress: clientKeypair.publicKey(),
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('rejects a challenge signed for a different address', async () => {
      const githubProof = proofFor();
      const challenge = await signedChallenge(githubProof);
      const otherAddress = Keypair.random().publicKey();

      await expect(
        service.verifyAndLink({
          githubProof,
          challenge,
          stellarAddress: otherAddress,
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('refuses to link an address that belongs to another GitHub account', async () => {
      const githubProof = proofFor('12345');
      const challenge = await signedChallenge(githubProof);
      repo.findOne.mockImplementation(
        async (options: { where: Record<string, string> }) =>
          options.where.stellarAddress
            ? { githubId: '777', stellarAddress: clientKeypair.publicKey() }
            : null,
      );

      await expect(
        service.verifyAndLink({
          githubProof,
          challenge,
          stellarAddress: clientKeypair.publicKey(),
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('replaces the address when the same GitHub account relinks', async () => {
      const githubProof = proofFor('12345');
      const challenge = await signedChallenge(githubProof);
      const existing = {
        id: 'link-1',
        githubId: '12345',
        githubUsername: 'octocat',
        stellarAddress: 'GOLD',
        verifiedAt: new Date('2020-01-01'),
      };
      repo.findOne.mockImplementation(
        async (options: { where: Record<string, string> }) =>
          options.where.githubId ? existing : null,
      );

      const link = await service.verifyAndLink({
        githubProof,
        challenge,
        stellarAddress: clientKeypair.publicKey(),
      });

      expect(link.stellarAddress).toBe(clientKeypair.publicKey());
      expect(link.verifiedAt.getFullYear()).toBeGreaterThan(2020);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('surfaces a user conflict without storing the link', async () => {
      const githubProof = proofFor('12345');
      const challenge = await signedChallenge(githubProof);
      repo.findOne.mockResolvedValue(null);
      users.findByGithubId.mockResolvedValue({ id: 'another-user' });

      await expect(
        service.verifyAndLink({
          githubProof,
          challenge,
          stellarAddress: clientKeypair.publicKey(),
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(users.updateProfile).not.toHaveBeenCalled();
    });
  });
});
