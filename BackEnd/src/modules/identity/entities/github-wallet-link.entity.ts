import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * A verified link between a GitHub account and a Stellar address.
 *
 * A row can only be created or replaced after the caller proves both
 * identities: a GitHub OAuth proof (short-lived JWT issued by the callback)
 * and a SEP-10 challenge transaction signed by the Stellar address.
 */
@Entity('github_wallet_links')
export class GithubWalletLink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** GitHub numeric user id; stable even when the login changes. */
  @Index('uq_github_wallet_link_github_id', { unique: true })
  @Column({ type: 'varchar', length: 64 })
  githubId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  githubUsername: string | null;

  /** Stellar account (G...) proven with a SEP-10 challenge signature. */
  @Index('idx_github_wallet_link_address')
  @Column({ type: 'varchar', length: 56 })
  stellarAddress: string;

  @Column({ type: 'timestamp' })
  verifiedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
