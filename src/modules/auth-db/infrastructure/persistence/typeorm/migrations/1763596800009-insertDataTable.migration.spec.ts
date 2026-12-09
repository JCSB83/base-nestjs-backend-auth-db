import { Between, QueryRunner } from 'typeorm';
import { InsertDataTableMigration1763596800009 } from './1763596800009-insertDataTable.migration';
import { SystemEntity } from '../entities/system.entity';
import { ProfileEntity } from '../entities/profile.entity';
import { OptionEntity } from '../entities/option.entity';
import { UserEntity } from '../entities/user.entity';
import { ProfileOptionEntity } from '../entities/profileOption.entity';
import { UserProfileEntity } from '../entities/userProfile.entity';
import { OptionCode } from '../enums/optionCode.enum';
import { Utils } from '../../../utils/utils';

describe('InsertDataTableMigration', () => {
  const migration = new InsertDataTableMigration1763596800009();
  const now = new Date('2026-01-01T00:00:00Z');
  let insert: jest.Mock;
  let remove: jest.Mock;
  let findOne: jest.Mock;
  let hash: jest.SpyInstance;
  let runner: QueryRunner;
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(now);
    hash = jest.spyOn(Utils, 'createHash').mockResolvedValue('hashed-password');
    insert = jest.fn().mockImplementation((entity: unknown) =>
      Promise.resolve({
        identifiers: [
          entity === SystemEntity
            ? { systemId: 'system' }
            : entity === ProfileEntity
              ? { profileId: 'profile' }
              : { userId: 'user' },
        ],
      }),
    );
    remove = jest.fn().mockResolvedValue({ affected: 1 });
    findOne = jest.fn().mockResolvedValue({ systemId: 'system' });
    runner = {
      manager: { insert, delete: remove, findOne },
    } as unknown as QueryRunner;
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });
  it('enlaza sistema, permisos, perfil y usuario usando los ids generados', async () => {
    await migration.up(runner);
    expect(insert).toHaveBeenCalledTimes(6);
    expect(insert).toHaveBeenNthCalledWith(1, SystemEntity, [
      expect.objectContaining({
        name: 'base',
        isActive: true,
        protected: true,
        createdAt: now,
      }),
    ]);
    expect(insert).toHaveBeenNthCalledWith(
      2,
      OptionEntity,
      Object.values(OptionCode).map((code, index): unknown =>
        expect.objectContaining({
          optionId: index + 1,
          code,
          isActive: true,
          systemId: 'system',
        }),
      ),
    );
    expect(insert).toHaveBeenNthCalledWith(3, ProfileEntity, [
      expect.objectContaining({
        name: 'admin',
        systemId: 'system',
        isInternal: true,
        isActive: true,
        createdAt: now,
      }),
    ]);
    expect(insert).toHaveBeenNthCalledWith(
      4,
      ProfileOptionEntity,
      Array.from({ length: 15 }, (_, i) => ({
        profileId: 'profile',
        optionId: i + 1,
      })),
    );
    expect(hash).toHaveBeenCalledWith('password123');
    expect(insert).toHaveBeenNthCalledWith(5, UserEntity, [
      expect.objectContaining({
        email: 'admin@base.com',
        password: 'hashed-password',
        createdAt: now,
        isActive: true,
      }),
    ]);
    expect(insert).toHaveBeenNthCalledWith(6, UserProfileEntity, [
      { userId: 'user', profileId: 'profile' },
    ]);
  });
  it.each([1, 2, 3, 4, 5, 6])(
    'detiene la siembra si falla la insercion %s',
    async (stage) => {
      const error = new Error('insert failed');
      for (let i = 1; i < stage; i++)
        insert.mockResolvedValueOnce({
          identifiers: [
            { systemId: 'system', profileId: 'profile', userId: 'user' },
          ],
        });
      insert.mockRejectedValueOnce(error);
      await expect(migration.up(runner)).rejects.toBe(error);
      expect(insert).toHaveBeenCalledTimes(stage);
    },
  );
  it('no inserta usuario ni relacion cuando falla el hash', async () => {
    const error = new Error('hash failed');
    hash.mockRejectedValue(error);
    await expect(migration.up(runner)).rejects.toBe(error);
    expect(insert).toHaveBeenCalledTimes(4);
  });
  it('revierte datos iniciales en el orden actual de dependencias', async () => {
    await migration.down(runner);
    expect(findOne).toHaveBeenCalledWith(SystemEntity, {
      where: { name: 'base' },
    });
    expect(remove).toHaveBeenCalledTimes(5);
    expect(remove).toHaveBeenNthCalledWith(1, ProfileOptionEntity, {
      optionId: Between(1, 15),
    });
    expect(remove).toHaveBeenNthCalledWith(2, OptionEntity, {
      optionId: Between(1, 15),
    });
    // La relacion UserProfile no se elimina actualmente; se documenta como defecto.
    expect(remove).toHaveBeenNthCalledWith(3, UserEntity, {
      email: 'admin@base.com',
    });
    expect(remove).toHaveBeenNthCalledWith(4, ProfileEntity, { name: 'admin' });
    expect(remove).toHaveBeenNthCalledWith(5, SystemEntity, { name: 'base' });
  });
  it('detiene la reversion ante un error de borrado', async () => {
    const error = new Error('delete failed');
    remove.mockRejectedValueOnce(error);
    await expect(migration.down(runner)).rejects.toBe(error);
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
