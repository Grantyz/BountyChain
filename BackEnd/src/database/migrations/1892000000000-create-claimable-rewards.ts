import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateClaimableRewards1892000000000 implements MigrationInterface {
  name = 'CreateClaimableRewards1892000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'claimable_rewards',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'githubId',
            type: 'varchar',
            length: '64',
            isNullable: false,
          },
          {
            name: 'stellarAddress',
            type: 'varchar',
            length: '56',
            isNullable: true,
          },
          {
            name: 'amount',
            type: 'numeric',
            precision: 18,
            scale: 7,
            isNullable: false,
          },
          {
            name: 'asset',
            type: 'varchar',
            length: '12',
            default: "'XLM'",
            isNullable: false,
          },
          {
            name: 'status',
            type: 'varchar',
            length: '20',
            default: "'pending'",
            isNullable: false,
          },
          {
            name: 'balanceId',
            type: 'varchar',
            length: '128',
            isNullable: true,
          },
          {
            name: 'funderPublicKey',
            type: 'varchar',
            length: '56',
            isNullable: false,
          },
          {
            name: 'escrowPublicKey',
            type: 'varchar',
            length: '56',
            isNullable: false,
          },
          {
            name: 'deadlineAt',
            type: 'timestamp',
            isNullable: false,
          },
          {
            name: 'claimedAt',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'transactionHash',
            type: 'varchar',
            length: '128',
            isNullable: true,
          },
          {
            name: 'failureReason',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'now()',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      'claimable_rewards',
      new TableIndex({
        name: 'idx_claimable_reward_github_id',
        columnNames: ['githubId'],
      }),
    );
    await queryRunner.createIndex(
      'claimable_rewards',
      new TableIndex({
        name: 'idx_claimable_reward_status',
        columnNames: ['status'],
      }),
    );
    await queryRunner.createIndex(
      'claimable_rewards',
      new TableIndex({
        name: 'idx_claimable_reward_balance_id',
        columnNames: ['balanceId'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('claimable_rewards', true);
  }
}
