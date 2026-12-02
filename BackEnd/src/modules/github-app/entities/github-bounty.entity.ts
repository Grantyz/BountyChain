import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum GithubBountyStatus {
  /** Bounty created from GitHub, escrow has not been funded yet. */
  UNFUNDED = 'unfunded',
  /** Escrow deposit confirmed, the reward can be released on merge. */
  FUNDED = 'funded',
  /** Release is in flight (payout approval submitted). */
  RELEASING = 'releasing',
  /** Reward approved and payout queued. */
  RELEASED = 'released',
  /** Release failed after funds were committed; needs manual reconciliation. */
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum GithubBountySource {
  LABEL = 'label',
  COMMAND = 'command',
}

/**
 * A bounty created from a GitHub issue via a `bounty:<amount>-<asset>` label or
 * a `/bounty <amount> <asset>` comment.
 *
 * The row doubles as the idempotency anchor for release: the unique
 * `(repoFullName, issueNumber)` pair means an issue can only ever own one
 * bounty, and a merged PR can only transition it out of `FUNDED` once.
 */
@Entity('github_bounties')
@Index('uq_github_bounty_repo_issue', ['repoFullName', 'issueNumber'], {
  unique: true,
})
@Index('idx_github_bounty_status', ['status'])
export class GithubBounty {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  repoFullName: string;

  @Column({ type: 'int' })
  issueNumber: number;

  @Column({ type: 'varchar', length: 512 })
  issueTitle: string;

  @Column({ type: 'varchar', length: 512 })
  issueUrl: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  maintainerLogin: string | null;

  /** Quest symbol passed to the Soroban `approve_submission` call. */
  @Column({ type: 'varchar', length: 64 })
  contractTaskId: string;

  @Column({ type: 'decimal', precision: 18, scale: 7 })
  rewardAmount: string;

  @Column({ type: 'varchar', length: 12 })
  rewardAsset: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: GithubBountyStatus.UNFUNDED,
  })
  status: GithubBountyStatus;

  @Column({ type: 'varchar', length: 20 })
  source: GithubBountySource;

  @Column({ type: 'varchar', length: 512, nullable: true })
  fundingUrl: string | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  escrowTransactionHash: string | null;

  @Column({ type: 'timestamp', nullable: true })
  fundedAt: Date | null;

  @Column({ type: 'varchar', length: 56, nullable: true })
  releasedToStellarAddress: string | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  approvalTransactionHash: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  payoutId: string | null;

  @Column({ type: 'int', nullable: true })
  releasedByPrNumber: number | null;

  @Column({ type: 'timestamp', nullable: true })
  releasedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  failureReason: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
