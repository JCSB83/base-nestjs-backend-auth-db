import { QueryRunner, Table, TableForeignKey } from 'typeorm';
import { CreateRefreshTokenTableMigration1763596800008 } from './1763596800008-createRefreshTokenTable.migration';

describe('CreateRefreshTokenTableMigration1763596800008', () => {
  let createTable: jest.Mock<Promise<void>, [Table]>;
  let createForeignKeys: jest.Mock<Promise<void>, [string, TableForeignKey[]]>;
  let createPrimaryKey: jest.Mock;
  let dropTable: jest.Mock;
  let runner: QueryRunner;
  const migration = new CreateRefreshTokenTableMigration1763596800008();
  beforeEach(() => {
    createTable = jest
      .fn<Promise<void>, [Table]>()
      .mockResolvedValue(undefined);
    createForeignKeys = jest
      .fn<Promise<void>, [string, TableForeignKey[]]>()
      .mockResolvedValue(undefined);
    createPrimaryKey = jest.fn().mockResolvedValue(undefined);
    dropTable = jest.fn().mockResolvedValue(undefined);
    runner = {
      createTable,
      createForeignKeys,
      createPrimaryKey,
      dropTable,
    } as unknown as QueryRunner;
  });
  it('crea la tabla con identidad y restricciones de integridad', async () => {
    await migration.up(runner);
    expect(createTable).toHaveBeenCalledTimes(1);
    const table = createTable.mock.calls[0][0];
    expect(table.name).toBe('auth_trn_user_refresh_token');
    expect(table.columns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'refresh_token_id',
          isPrimary: true,
          type: 'uuid',
        }),
      ]),
    );

    const foreignKeys = table.foreignKeys;

    expect(foreignKeys).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          columnNames: ['user_id'],
          referencedTableName: 'auth_mae_user',
          referencedColumnNames: ['user_id'],
          onDelete: 'CASCADE',
        }),
      ]),
    );
    expect(table.columns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'expires_at',
          type: 'timestamptz',
          isNullable: false,
        }),
        expect.objectContaining({
          name: 'jti',
          type: 'varchar',
          length: '36',
          isNullable: false,
        }),
      ]),
    );
  });
  it('revierte eliminando la tabla correspondiente', async () => {
    await migration.down(runner);
    expect(dropTable).toHaveBeenCalledWith('auth_trn_user_refresh_token');
  });
  it('propaga errores de creacion sin continuar con restricciones', async () => {
    const error = new Error('create failed');
    createTable.mockRejectedValue(error);
    await expect(migration.up(runner)).rejects.toBe(error);
    expect(createForeignKeys).not.toHaveBeenCalled();
    expect(createPrimaryKey).not.toHaveBeenCalled();
  });
  it('propaga errores al revertir', async () => {
    const error = new Error('drop failed');
    dropTable.mockRejectedValue(error);
    await expect(migration.down(runner)).rejects.toBe(error);
  });
});
