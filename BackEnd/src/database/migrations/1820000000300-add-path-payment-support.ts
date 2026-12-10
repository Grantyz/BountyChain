import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * AddPathPaymentSupport
 *
 * Adds the columns behind issue #9 (fund in any asset, pay out in the
 * contributor's preferred asset):
 *
 * - `users.preferredPayoutAsset` stores the asset a contributor wants to be
 *   paid in. `NULL` means no preference, so payouts keep the escrow asset.
 * - `payouts.deliveredAsset` / `payouts.deliveredAmount` record what the
 *   recipient actually received after a path payment (which can differ from
 *   the escrow asset when a conversion succeeded).
 *
 * All statements are idempotent so environments with partially applied
 * schema changes can re-run the migration safely.
 */
export class AddPathPaymentSupport1820000000300 implements MigrationInterface {
  name = 'AddPathPaymentSupport1820000000300';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "preferredPayoutAsset" varchar(69)
    `);

    await queryRunner.query(`
      ALTER TABLE "payouts"
      ADD COLUMN IF NOT EXISTS "deliveredAsset" varchar(69)
    `);

    await queryRunner.query(`
      ALTER TABLE "payouts"
      ADD COLUMN IF NOT EXISTS "deliveredAmount" numeric(18, 7)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "payouts" DROP COLUMN IF EXISTS "deliveredAmount"`,
    );
    await queryRunner.query(
      `ALTER TABLE "payouts" DROP COLUMN IF EXISTS "deliveredAsset"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN IF EXISTS "preferredPayoutAsset"`,
    );
  }
}
