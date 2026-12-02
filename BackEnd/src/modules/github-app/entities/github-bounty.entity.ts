import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('github_bounties')
export class GitHubBounty {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  githubInstallationId: number;

  @Column()
  repositoryOwner: string;

  @Column()
  repositoryName: string;

  @Column()
  issueNumber: number;

  @Column()
  questId: string;

  @Column({ default: 'unfunded' })
  status: 'unfunded' | 'funded' | 'paid' | 'refunded';

  @Column()
  amount: number;

  @Column()
  asset: string;

  @Column({ nullable: true })
  escrowTransactionHash?: string;

  @Column({ nullable: true })
  fundingLink?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
