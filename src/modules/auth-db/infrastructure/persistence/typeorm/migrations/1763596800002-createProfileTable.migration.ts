import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableUnique } from 'typeorm';

export class CreateProfileTableMigration1763596800002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'auth_mae_profile',
        columns: [
          {
            name: 'profile_id',
            type: 'uuid',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'uuid',
            primaryKeyConstraintName: 'auth_mae_profile_pk',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '50',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'is_internal',
            type: 'boolean',
            isNullable: false,
          },
          {
            name: 'is_active',
            type: 'boolean',
            isNullable: false,
          },
          {
            name: 'created_by',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'updated_by',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'protected',
            type: 'boolean',
            isNullable: false,
          },
          {
            name: 'system_id',
            type: 'uuid',
            isNullable: false,
          }
        ],
        uniques: [
          new TableUnique({
            name: 'auth_mae_profile_name_uq',
            columnNames: ['name'],
          }),
        ]
      }),
    );

    await queryRunner.createForeignKeys('auth_mae_profile', [
      new TableForeignKey({
        name: 'auth_mae_profile_system_fk',
        columnNames: ['system_id'],
        referencedTableName: 'auth_mae_system',
        referencedColumnNames: ['system_id'],
      })
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('auth_mae_profile');
  }
}
