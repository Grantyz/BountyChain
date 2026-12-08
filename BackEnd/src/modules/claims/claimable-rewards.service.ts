import {
  BadGatewayException,
  ForbiddenException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Asset,
  Claimant,
  Horizon,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
} from 'stellar-sdk';
import { Repository } from 'typeorm';
import { GithubLinkService } from '../identity/github-link.service';
import { CreateClaimableRewardDto } from './dto/create-claimable-reward.dto';
import {
  ClaimableReward,
  ClaimableRewardStatus,
} from './entities/claimable-reward.entity';

const DEFAULT_RECLAIM_DAYS = 90;
const BALANCE_LOOKUP_LIMIT = 20;

export interface ClaimResult {
  claimed: ClaimableReward[];
  skipped: Array<{ id: string; reason: string }>;
}

interface BalanceRecord {
  id: string;
  amount: string;
  asset: string;
  sponsor?: string;
}

/**
 * Rewards for contributors without a linked wallet.
 *
 * Stellar claimable balances need a claimant account, which does not exist
 * yet, so the balance names a server-held escrow account as claimant instead.
 * Once the contributor links a wallet the escrow claims the balance and pays
 * the wallet. The funder becomes a claimant after `deadlineAt`, so expired
 * rewards can be reclaimed.
 */
@Injectable()
export class ClaimableRewardsService {
  private readonly logger = new Logger(ClaimableRewardsService.name);
  private readonly horizon: Horizon.Server;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(ClaimableReward)
    private readonly rewards: Repository<ClaimableReward>,
    private readonly githubLinks: GithubLinkService,
  ) {
    const isMainnet =
      this.configService.get<string>('STELLAR_NETWORK', 'testnet') ===
      'mainnet';
    this.horizon = new Horizon.Server(
      this.configService.get<string>(
        'HORIZON_URL',
        isMainnet
          ? 'https://horizon.stellar.org'
          : 'https://horizon-testnet.stellar.org',
      ),
      { allowHttp: false },
    );
  }

  /** Escrow a reward as a claimable balance keyed by GitHub user id. */
  async createReward(dto: CreateClaimableRewardDto): Promise<ClaimableReward> {
    const funder = this.funderKeypair();
    const escrow = this.escrowKeypair();
    const assetCode = (dto.asset ?? 'XLM').toUpperCase();
    const asset = this.resolveAsset(assetCode, funder.publicKey());
    const deadlineAt = this.deadline();

    const sourceAccount = await this.loadAccount(funder.publicKey());
    const transaction = new TransactionBuilder(sourceAccount, {
      fee: '1000000',
      networkPassphrase: this.networkPassphrase(),
    })
      .addOperation(
        Operation.createClaimableBalance({
          asset,
          amount: dto.amount.toFixed(7),
          claimants: [
            new Claimant(escrow.publicKey(), Claimant.predicateUnconditional()),
            new Claimant(
              funder.publicKey(),
              Claimant.predicateNot(
                Claimant.predicateBeforeAbsoluteTime(
                  String(Math.floor(deadlineAt.getTime() / 1000)),
                ),
              ),
            ),
          ],
        }),
      )
      .setTimeout(30)
      .build();
    transaction.sign(funder);

    const submitted = await this.submit(transaction);
    const balanceId = await this.findCreatedBalance(
      escrow.publicKey(),
      funder.publicKey(),
    );

    const reward = this.rewards.create({
      githubId: dto.githubId,
      amount: dto.amount.toFixed(7),
      asset: assetCode,
      status: ClaimableRewardStatus.PENDING,
      balanceId,
      funderPublicKey: funder.publicKey(),
      escrowPublicKey: escrow.publicKey(),
      deadlineAt,
      claimedAt: null,
      transactionHash: submitted.hash ?? null,
      failureReason: null,
    });
    const saved = await this.rewards.save(reward);
    this.logger.log(
      `Escrowed ${saved.amount} ${assetCode} for GitHub ${dto.githubId} (balance ${balanceId})`,
    );
    return saved;
  }

  /** Pending rewards for the signed-in user's linked GitHub account. */
  async findForAddress(stellarAddress: string): Promise<ClaimableReward[]> {
    const githubId = await this.githubIdForAddress(stellarAddress);
    return this.rewards.find({
      where: { githubId, status: ClaimableRewardStatus.PENDING },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Claim every pending reward for the wallet's linked GitHub account. The
   * escrow claims each balance and forwards it to the wallet in one
   * transaction, so a contributor without XLM can still receive the reward.
   */
  async claimForAddress(stellarAddress: string): Promise<ClaimResult> {
    const githubId = await this.githubIdForAddress(stellarAddress);
    const pending = await this.rewards.find({
      where: { githubId, status: ClaimableRewardStatus.PENDING },
    });
    if (pending.length === 0) {
      return { claimed: [], skipped: [] };
    }

    const skipped: ClaimResult['skipped'] = [];
    const claimable: ClaimableReward[] = [];
    for (const reward of pending) {
      const exists = await this.balanceExists(reward.balanceId);
      if (exists) {
        claimable.push(reward);
      } else {
        reward.status = ClaimableRewardStatus.RECLAIMED;
        reward.failureReason = 'Claimable balance no longer exists';
        await this.rewards.save(reward);
        skipped.push({ id: reward.id, reason: reward.failureReason });
      }
    }

    if (claimable.length === 0) {
      return { claimed: [], skipped };
    }

    const escrow = this.escrowKeypair();
    const sourceAccount = await this.loadAccount(escrow.publicKey());
    const builder = new TransactionBuilder(sourceAccount, {
      fee: '1000000',
      networkPassphrase: this.networkPassphrase(),
    }).setTimeout(60);

    for (const reward of claimable) {
      const asset = this.resolveAsset(reward.asset, reward.funderPublicKey);
      builder
        .addOperation(
          Operation.claimClaimableBalance({
            balanceId: reward.balanceId as string,
          }),
        )
        .addOperation(
          Operation.payment({
            destination: stellarAddress,
            asset,
            amount: Number(reward.amount).toFixed(7),
          }),
        );
    }

    const transaction = builder.build();
    transaction.sign(escrow);

    let hash: string | null = null;
    try {
      const submitted = await this.horizon.submitTransaction(transaction);
      hash = submitted.hash ?? null;
    } catch (error) {
      this.logger.error(
        `Claim transaction failed for GitHub ${githubId}: ${this.describe(error)}`,
      );
      throw new BadGatewayException('Could not claim the pending rewards');
    }

    const claimedAt = new Date();
    for (const reward of claimable) {
      reward.status = ClaimableRewardStatus.CLAIMED;
      reward.stellarAddress = stellarAddress;
      reward.claimedAt = claimedAt;
      reward.transactionHash = hash;
      reward.failureReason = null;
    }
    const claimed = await this.rewards.save(claimable);
    this.logger.log(
      `Claimed ${claimed.length} reward(s) for GitHub ${githubId} to ${stellarAddress}`,
    );
    return { claimed, skipped };
  }

  /**
   * Return unclaimed rewards to their funder after the deadline. Runs daily so
   * expired rewards do not sit in limbo forever.
   */
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async reclaimExpired(): Promise<number> {
    const expired = await this.rewards
      .createQueryBuilder('reward')
      .where('reward.status = :status', {
        status: ClaimableRewardStatus.PENDING,
      })
      .andWhere('reward.deadlineAt <= :now', { now: new Date() })
      .getMany();
    if (expired.length === 0) {
      return 0;
    }

    const funder = this.funderKeypair();
    let reclaimed = 0;
    for (const reward of expired) {
      try {
        const sourceAccount = await this.loadAccount(funder.publicKey());
        const transaction = new TransactionBuilder(sourceAccount, {
          fee: '1000000',
          networkPassphrase: this.networkPassphrase(),
        })
          .addOperation(
            Operation.claimClaimableBalance({
              balanceId: reward.balanceId as string,
            }),
          )
          .setTimeout(30)
          .build();
        transaction.sign(funder);
        const submitted = await this.horizon.submitTransaction(transaction);
        reward.status = ClaimableRewardStatus.RECLAIMED;
        reward.claimedAt = new Date();
        reward.transactionHash = submitted.hash ?? null;
        reward.failureReason = null;
        reclaimed += 1;
      } catch (error) {
        // A missing balance means someone already claimed it.
        reward.status = ClaimableRewardStatus.RECLAIMED;
        reward.failureReason = this.describe(error);
      }
      await this.rewards.save(reward);
    }

    this.logger.log(`Reclaimed ${reclaimed} expired reward(s)`);
    return reclaimed;
  }

  private async githubIdForAddress(stellarAddress: string): Promise<string> {
    const link = await this.githubLinks.findForAddress(stellarAddress);
    if (!link) {
      throw new ForbiddenException(
        'Link your GitHub account before claiming rewards',
      );
    }
    return link.githubId;
  }

  private async balanceExists(balanceId: string | null): Promise<boolean> {
    if (!balanceId) {
      return false;
    }
    try {
      await this.horizon.claimableBalances().claimableBalance(balanceId).call();
      return true;
    } catch (error) {
      if (this.isNotFound(error)) {
        return false;
      }
      throw new BadGatewayException(
        'Could not read the claimable balance from Horizon',
      );
    }
  }

  /** Horizon does not return the new balance id, so read it back by claimant. */
  private async findCreatedBalance(
    escrowPublicKey: string,
    funderPublicKey: string,
  ): Promise<string> {
    const page = await this.horizon
      .claimableBalances()
      .claimant(escrowPublicKey)
      .sponsor(funderPublicKey)
      .order('desc')
      .limit(BALANCE_LOOKUP_LIMIT)
      .call();
    const records = (page as { records?: BalanceRecord[] }).records ?? [];
    if (records.length === 0) {
      throw new BadGatewayException(
        'The claimable balance was submitted but could not be found',
      );
    }
    return records[0].id;
  }

  private async loadAccount(publicKey: string) {
    try {
      return await this.horizon.loadAccount(publicKey);
    } catch {
      this.logger.error(`Could not load Stellar account ${publicKey}`);
      throw new ServiceUnavailableException(
        'Stellar account for claimable rewards is not available',
      );
    }
  }

  private async submit(
    transaction: ReturnType<TransactionBuilder['build']>,
  ): Promise<{ hash?: string }> {
    try {
      return await this.horizon.submitTransaction(transaction);
    } catch (error) {
      this.logger.error(
        `Claimable balance submission failed: ${this.describe(error)}`,
      );
      throw new BadGatewayException(
        'Could not create the claimable balance on Stellar',
      );
    }
  }

  private funderKeypair(): Keypair {
    const secret =
      this.configService.get<string>('SOROBAN_SECRET_KEY') ||
      this.configService.get<string>('STELLAR_ADMIN_SECRET');
    if (!secret) {
      throw new ServiceUnavailableException(
        'A Stellar funder secret is not configured for claimable rewards',
      );
    }
    return this.parseKeypair(secret, 'funder');
  }

  private escrowKeypair(): Keypair {
    const secret = this.configService.get<string>('CLAIM_ESCROW_SECRET');
    if (!secret) {
      throw new ServiceUnavailableException(
        'CLAIM_ESCROW_SECRET is not configured for claimable rewards',
      );
    }
    return this.parseKeypair(secret, 'escrow');
  }

  private parseKeypair(secret: string, label: string): Keypair {
    try {
      return Keypair.fromSecret(secret);
    } catch {
      throw new ServiceUnavailableException(
        `The ${label} Stellar secret is not a valid key`,
      );
    }
  }

  private deadline(): Date {
    const days = Number(
      this.configService.get<string>(
        'CLAIM_RECLAIM_DAYS',
        String(DEFAULT_RECLAIM_DAYS),
      ),
    );
    const safeDays =
      Number.isFinite(days) && days > 0 ? days : DEFAULT_RECLAIM_DAYS;
    return new Date(Date.now() + safeDays * 24 * 60 * 60 * 1000);
  }

  private resolveAsset(code: string, issuer: string): Asset {
    if (code === 'XLM' || code === 'NATIVE') {
      return Asset.native();
    }
    return new Asset(
      code,
      this.configService.get<string>('STELLAR_ASSET_ISSUER', issuer),
    );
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

  private isNotFound(error: unknown): boolean {
    const status = (error as { response?: { status?: number } })?.response
      ?.status;
    return status === 404;
  }

  private describe(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
