import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateOptionTableMigration1763596800003 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'auth_sys_option',
        columns: [
          {
            name: 'option_id',
            type: 'int',
            isPrimary: true,
            isNullable: false,
            primaryKeyConstraintName: 'auth_sys_option_pk',
          },
          {
            name: 'code',
            type: 'varchar',
            length: '50',
            isNullable: false,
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
            name: 'is_active',
            type: 'boolean',
            isNullable: false,
          },
          {
            name: 'system_id',
            type: 'uuid',
            isNullable: false,
          },
        ],
      }),
    );

    await queryRunner.createForeignKeys('auth_sys_option', [
      new TableForeignKey({
        name: 'auth_sys_option_system_fk',
        columnNames: ['system_id'],
        referencedTableName: 'auth_mae_system',
        referencedColumnNames: ['system_id'],
      })
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('auth_sys_option');
  }
}
