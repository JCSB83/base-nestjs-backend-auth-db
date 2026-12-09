import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
} from 'typeorm';

export class CreateUserProfileTableMigration1763596800006 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'auth_rel_user_profile',
        columns: [
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'profile_id',
            type: 'uuid',
            isNullable: false,
          },
        ],
      }),
    );

    await queryRunner.createPrimaryKey(
      'auth_rel_user_profile',
      ['user_id', 'profile_id'],
      'auth_rel_user_profile_pk',
    );
    await queryRunner.createForeignKeys('auth_rel_user_profile', [
      new TableForeignKey({
        name: 'auth_rel_user_profile_user_fk',
        columnNames: ['user_id'],
        referencedTableName: 'auth_mae_user',
        referencedColumnNames: ['user_id'],
      }),
      new TableForeignKey({
        name: 'auth_rel_user_profile_profile_fk',
        columnNames: ['profile_id'],
        referencedTableName: 'auth_mae_profile',
        referencedColumnNames: ['profile_id'],
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('auth_rel_user_profile');
  }
}
