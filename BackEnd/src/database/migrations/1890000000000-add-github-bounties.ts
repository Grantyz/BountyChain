import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGithubBounties1890000000000 implements MigrationInterface {
  name = 'AddGithubBounties1890000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "github_bounties" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "repoFullName" varchar(255) NOT NULL,
        "issueNumber" integer NOT NULL,
        "issueTitle" varchar(512) NOT NULL,
        "issueUrl" varchar(512) NOT NULL,
        "maintainerLogin" varchar(255),
        "contractTaskId" varchar(64) NOT NULL,
        "rewardAmount" numeric(18,7) NOT NULL,
        "rewardAsset" varchar(12) NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'unfunded',
        "source" varchar(20) NOT NULL,
        "fundingUrl" varchar(512),
        "escrowTransactionHash" varchar(128),
        "fundedAt" TIMESTAMP,
        "releasedToStellarAddress" varchar(56),
        "approvalTransactionHash" varchar(128),
        "payoutId" varchar(64),
        "releasedByPrNumber" integer,
        "releasedAt" TIMESTAMP,
        "failureReason" text,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_github_bounties" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_github_bounty_repo_issue"
      ON "github_bounties" ("repoFullName", "issueNumber")
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_github_bounty_status"
      ON "github_bounties" ("status")
    `);

    await queryRunner.query(`
      CREATE TABLE "github_webhook_deliveries" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "deliveryId" varchar(128) NOT NULL,
        "eventType" varchar(64) NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'processing',
        "error" text,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_github_webhook_deliveries" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_github_webhook_delivery_id"
      ON "github_webhook_deliveries" ("deliveryId")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "uq_github_webhook_delivery_id"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "github_webhook_deliveries"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_github_bounty_status"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "uq_github_bounty_repo_issue"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "github_bounties"`);
  }
}
