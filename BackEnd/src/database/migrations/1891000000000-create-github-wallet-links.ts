import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateGithubWalletLinks1891000000000 implements MigrationInterface {
  name = 'CreateGithubWalletLinks1891000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'github_wallet_links',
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
            name: 'githubUsername',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'stellarAddress',
            type: 'varchar',
            length: '56',
            isNullable: false,
          },
          {
            name: 'verifiedAt',
            type: 'timestamp',
            isNullable: false,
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
      'github_wallet_links',
      new TableIndex({
        name: 'uq_github_wallet_link_github_id',
        columnNames: ['githubId'],
        isUnique: true,
      }),
    );
    await queryRunner.createIndex(
      'github_wallet_links',
      new TableIndex({
        name: 'idx_github_wallet_link_address',
        columnNames: ['stellarAddress'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('github_wallet_links', true);
  }
}
