import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum GithubWebhookDeliveryStatus {
  PROCESSING = 'processing',
  PROCESSED = 'processed',
  FAILED = 'failed',
}

/**
 * Records every GitHub delivery ID that reached the app.
 *
 * GitHub retries a delivery with the *same* `X-GitHub-Delivery` ID, so recording
 * it makes processing idempotent. A failed delivery is removed so GitHub's
 * retry is accepted; release itself is additionally guarded at the bounty level.
 */
@Entity('github_webhook_deliveries')
export class GithubWebhookDelivery {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('uq_github_webhook_delivery_id', { unique: true })
  @Column({ type: 'varchar', length: 128 })
  deliveryId: string;

  @Column({ type: 'varchar', length: 64 })
  eventType: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: GithubWebhookDeliveryStatus.PROCESSING,
  })
  status: GithubWebhookDeliveryStatus;

  @Column({ type: 'text', nullable: true })
  error: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
