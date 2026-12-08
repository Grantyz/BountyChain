import {
  ConflictException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Keypair, Networks, WebAuth } from 'stellar-sdk';
import { Repository } from 'typeorm';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import {
  GithubChallengeRequestDto,
  GithubChallengeResponseDto,
  GithubLinkRequestDto,
  GithubOAuthProfileDto,
} from './dto/github-link.dto';
import { GithubWalletLink } from './entities/github-wallet-link.entity';

/** PEG: a GitHub OAuth proof is only valid for a few minutes. */
export const GITHUB_PROOF_TTL = '10m';
export const GITHUB_PROOF_TYPE = 'github-wallet-link';
export const SEP10_CHALLENGE_TTL_SECONDS = 300;

export interface GithubProofPayload {
  typ: typeof GITHUB_PROOF_TYPE;
  githubId: string;
  githubUsername?: string;
}

/**
 * Links a GitHub account to a Stellar address only when the caller proves both
 * identities:
 *
 * 1. GitHub OAuth returns a short-lived signed proof for the GitHub account.
 * 2. The SEP-10 challenge (whose memo is the GitHub id) is signed by the
 *    Stellar wallet's key.
 *
 * The memo binding means a challenge issued for one GitHub account cannot be
 * reused to link a different one.
 */
@Injectable()
export class GithubLinkService {
  private readonly logger = new Logger(GithubLinkService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    @InjectRepository(GithubWalletLink)
    private readonly links: Repository<GithubWalletLink>,
    private readonly usersService: UsersService,
  ) {}

  /** Sign the GitHub OAuth profile so the callback can hand it to the client. */
  issueGithubProof(profile: GithubOAuthProfileDto): string {
    if (!profile?.githubId) {
      throw new UnauthorizedException('GitHub profile is missing its id');
    }
    return this.jwtService.sign(
      {
        typ: GITHUB_PROOF_TYPE,
        githubId: profile.githubId,
        githubUsername: profile.username,
      },
      { expiresIn: GITHUB_PROOF_TTL },
    );
  }

  /** Verify a GitHub proof JWT and return its account details. */
  verifyGithubProof(proof: string): GithubProofPayload {
    let payload: GithubProofPayload;
    try {
      payload = this.jwtService.verify<GithubProofPayload>(proof);
    } catch {
      throw new UnauthorizedException('GitHub proof is invalid or expired');
    }
    if (
      payload?.typ !== GITHUB_PROOF_TYPE ||
      !payload.githubId ||
      !/^\d+$/.test(payload.githubId)
    ) {
      throw new UnauthorizedException('GitHub proof is invalid');
    }
    return payload;
  }

  /** Build the SEP-10 challenge bound to the proof's GitHub account. */
  buildChallenge(dto: GithubChallengeRequestDto): GithubChallengeResponseDto {
    const proof = this.verifyGithubProof(dto.githubProof);
    const challenge = WebAuth.buildChallengeTx(
      this.serverKeypair(),
      dto.stellarAddress,
      this.homeDomain(),
      SEP10_CHALLENGE_TTL_SECONDS,
      this.networkPassphrase(),
      this.webAuthDomain(),
      proof.githubId,
    );

    return {
      challenge,
      networkPassphrase: this.networkPassphrase(),
      expiresAt: new Date(Date.now() + SEP10_CHALLENGE_TTL_SECONDS * 1000),
    };
  }

  /**
   * Verify the signed challenge and store the link. Repeating the flow with a
   * new proof replaces the previous address for the same GitHub account.
   */
  async verifyAndLink(dto: GithubLinkRequestDto): Promise<GithubWalletLink> {
    const proof = this.verifyGithubProof(dto.githubProof);
    const clientAddress = this.verifySep10Challenge(
      dto.challenge,
      proof.githubId,
    );

    if (clientAddress !== dto.stellarAddress) {
      throw new UnauthorizedException(
        'Challenge was not signed by the supplied Stellar address',
      );
    }

    const addressOwner = await this.links.findOne({
      where: { stellarAddress: dto.stellarAddress },
    });
    if (addressOwner && addressOwner.githubId !== proof.githubId) {
      throw new ConflictException(
        'This Stellar address is already linked to another GitHub account',
      );
    }

    const existing = await this.links.findOne({
      where: { githubId: proof.githubId },
    });
    const link =
      existing ??
      this.links.create({
        githubId: proof.githubId,
      });
    link.githubUsername = proof.githubUsername ?? null;
    link.stellarAddress = dto.stellarAddress;
    link.verifiedAt = new Date();
    const saved = await this.links.save(link);

    await this.attachToUser(proof, dto.stellarAddress);
    this.logger.log(`Linked GitHub ${proof.githubId} to ${dto.stellarAddress}`);
    return saved;
  }

  /** Verified link for a GitHub account, if one exists. */
  async findForGithubId(githubId: string): Promise<GithubWalletLink | null> {
    return this.links.findOne({ where: { githubId } });
  }

  /** Verified link for a Stellar address, if one exists. */
  async findForAddress(
    stellarAddress: string,
  ): Promise<GithubWalletLink | null> {
    return this.links.findOne({ where: { stellarAddress } });
  }

  private verifySep10Challenge(
    challenge: string,
    expectedGithubId: string,
  ): string {
    const serverPublicKey = this.serverKeypair().publicKey();
    const networkPassphrase = this.networkPassphrase();

    let details: ReturnType<typeof WebAuth.readChallengeTx>;
    try {
      details = WebAuth.readChallengeTx(
        challenge,
        serverPublicKey,
        networkPassphrase,
        this.homeDomain(),
        this.webAuthDomain(),
      );
    } catch {
      throw new UnauthorizedException('SEP-10 challenge is invalid');
    }

    if (!details.memo || details.memo !== expectedGithubId) {
      throw new UnauthorizedException(
        'SEP-10 challenge was issued for a different GitHub account',
      );
    }

    try {
      const signers = WebAuth.verifyChallengeTxSigners(
        challenge,
        serverPublicKey,
        networkPassphrase,
        [details.clientAccountID],
        this.homeDomain(),
        this.webAuthDomain(),
      );
      if (!signers.includes(details.clientAccountID)) {
        throw new UnauthorizedException(
          'Challenge is missing the wallet signature',
        );
      }
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Challenge is not signed by the wallet');
    }

    return details.clientAccountID;
  }

  /** Keep `users.githubId` in sync so payout/claims code can find the account. */
  private async attachToUser(
    proof: GithubProofPayload,
    stellarAddress: string,
  ): Promise<void> {
    let user: User | null = null;
    try {
      user = await this.usersService.findByAddress(stellarAddress);
    } catch {
      return;
    }
    if (!user || user.githubId === proof.githubId) {
      return;
    }

    const other = await this.usersService.findByGithubId(proof.githubId);
    if (other && other.id !== user.id) {
      throw new ConflictException(
        'This GitHub account is already linked to another BountyChain user',
      );
    }

    try {
      await this.usersService.updateProfile(stellarAddress, {
        githubId: proof.githubId,
        username: user.username ?? proof.githubUsername,
      });
    } catch (error) {
      this.logger.warn(
        `Could not attach GitHub ${proof.githubId} to user ${user.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private serverKeypair(): Keypair {
    const secret =
      this.configService.get<string>('SEP10_SERVER_SECRET') ||
      this.configService.get<string>('STELLAR_ADMIN_SECRET') ||
      this.configService.get<string>('SOROBAN_SECRET_KEY');
    if (!secret) {
      throw new ServiceUnavailableException(
        'SEP-10 server key (SEP10_SERVER_SECRET) is not configured',
      );
    }
    try {
      return Keypair.fromSecret(secret);
    } catch {
      throw new ServiceUnavailableException(
        'SEP-10 server key is not a valid Stellar secret key',
      );
    }
  }

  private networkPassphrase(): string {
    const configured = this.configService.get<string>(
      'STELLAR_NETWORK_PASSPHRASE',
    );
    if (configured) {
      return configured;
    }
    return this.configService.get<string>('STELLAR_NETWORK', 'testnet') ===
      'mainnet'
      ? Networks.PUBLIC
      : Networks.TESTNET;
  }

  private homeDomain(): string {
    return this.configService.get<string>(
      'SEP10_HOME_DOMAIN',
      'bountychain.io',
    );
  }

  private webAuthDomain(): string {
    return this.configService.get<string>(
      'SEP10_WEB_AUTH_DOMAIN',
      this.homeDomain(),
    );
  }
}
