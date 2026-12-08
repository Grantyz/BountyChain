import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum ClaimableRewardStatus {
  PENDING = 'pending',
  CLAIMED = 'claimed',
  RECLAIMED = 'reclaimed',
  FAILED = 'failed',
}

/**
 * A reward escrowed as a Stellar claimable balance for a GitHub contributor
 * who has not linked a wallet yet.
 *
 * The escrow account is an unconditional claimant, so the API can pay the
 * contributor as soon as they link a wallet. The funder is a claimant only
 * after `deadlineAt`, so unclaimed rewards return to it.
 */
@Entity('claimable_rewards')
export class ClaimableReward {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** GitHub numeric user id the reward belongs to. */
  @Index('idx_claimable_reward_github_id')
  @Column({ type: 'varchar', length: 64 })
  githubId: string;

  /** Set when the reward is paid out. */
  @Column({ type: 'varchar', length: 56, nullable: true })
  stellarAddress: string | null;

  @Column({ type: 'numeric', precision: 18, scale: 7 })
  amount: string;

  @Column({ type: 'varchar', length: 12, default: 'XLM' })
  asset: string;

  @Index('idx_claimable_reward_status')
  @Column({
    type: 'varchar',
    length: 20,
    default: ClaimableRewardStatus.PENDING,
  })
  status: ClaimableRewardStatus;

  /** Horizon id of the claimable balance (hex). */
  @Index('idx_claimable_reward_balance_id')
  @Column({ type: 'varchar', length: 128, nullable: true })
  balanceId: string | null;

  /** Account that funded the balance and can reclaim it after the deadline. */
  @Column({ type: 'varchar', length: 56 })
  funderPublicKey: string;

  /** Account that can claim the balance on the contributor's behalf. */
  @Column({ type: 'varchar', length: 56 })
  escrowPublicKey: string;

  @Column({ type: 'timestamp' })
  deadlineAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  claimedAt: Date | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  transactionHash: string | null;

  @Column({ type: 'text', nullable: true })
  failureReason: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
