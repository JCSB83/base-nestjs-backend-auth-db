import { QueryRunner, Table, TableForeignKey } from 'typeorm';
import { CreateUserProfileTableMigration1763596800006 } from './1763596800006-createUserProfileTable.migration';

describe('CreateUserProfileTableMigration1763596800006', () => {
  let createTable: jest.Mock<Promise<void>, [Table]>;
  let createForeignKeys: jest.Mock<Promise<void>, [string, TableForeignKey[]]>;
  let createPrimaryKey: jest.Mock;
  let dropTable: jest.Mock;
  let runner: QueryRunner;
  const migration = new CreateUserProfileTableMigration1763596800006();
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
    expect(table.name).toBe('auth_rel_user_profile');
    expect(createPrimaryKey).toHaveBeenCalledWith(
      'auth_rel_user_profile',
      ['user_id', 'profile_id'],
      'auth_rel_user_profile_pk',
    );
    expect(createTable.mock.invocationCallOrder[0]).toBeLessThan(
      createPrimaryKey.mock.invocationCallOrder[0],
    );

    const foreignKeys = createForeignKeys.mock.calls[0][1];
    expect(createForeignKeys.mock.calls[0][0]).toBe('auth_rel_user_profile');
    expect(createTable.mock.invocationCallOrder[0]).toBeLessThan(
      createForeignKeys.mock.invocationCallOrder[0],
    );
    expect(foreignKeys).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          columnNames: ['user_id'],
          referencedTableName: 'auth_mae_user',
          referencedColumnNames: ['user_id'],
        }),
      ]),
    );
    expect(foreignKeys).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          columnNames: ['profile_id'],
          referencedTableName: 'auth_mae_profile',
          referencedColumnNames: ['profile_id'],
        }),
      ]),
    );
  });
  it('revierte eliminando la tabla correspondiente', async () => {
    await migration.down(runner);
    expect(dropTable).toHaveBeenCalledWith('auth_rel_user_profile');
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
