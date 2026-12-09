import { Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UserRepository } from './user.repository';
import { OptionRepository } from './option.repository';
import { UserEntity } from '../entities/user.entity';
import { ProfileEntity } from '../entities/profile.entity';
import { OptionEntity } from '../entities/option.entity';
import { Utils } from '../../../utils/utils';

describe('UserRepository', () => {
  const profile = {
    profileId: 'profile',
    name: 'reader',
    description: 'Read access',
    isInternal: false,
    isActive: true,
    createdAt: new Date('2026-01-01'),
    createdBy: 'creator',
    updatedAt: undefined,
    updatedBy: undefined,
    protected: false,
    systemId: 'system',
  };
  const publicUser = {
    userId: 'user',
    displayName: 'Test',
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
    phone: '123',
    isActive: true,
    createdAt: new Date('2026-01-01'),
    createdBy: 'creator',
    updatedAt: undefined,
    updatedBy: 'editor',
  };
  let findOne: jest.Mock;
  let hash: jest.SpyInstance;
  let repo: UserRepository;
  let entity: UserEntity;
  beforeEach(() => {
    jest.spyOn(Logger, 'log').mockImplementation(() => undefined);
    jest.spyOn(Logger, 'error').mockImplementation(() => undefined);
    hash = jest.spyOn(Utils, 'createHash').mockResolvedValue('hashed-password');
    entity = Object.assign(new UserEntity(), publicUser, {
      password: 'private',
      protected: true,
      profiles: [
        Object.assign(new ProfileEntity(), profile, {
          options: [Object.assign(new OptionEntity(), { code: 'USER_READ' })],
        }),
      ],
    });
    findOne = jest.fn().mockResolvedValue(entity);
    repo = new UserRepository(
      {
        manager: { getRepository: jest.fn().mockReturnValue({ findOne }) },
      } as unknown as DataSource,
      {} as OptionRepository,
    );
  });
  afterEach(() => jest.restoreAllMocks());
  const methods = [
    'getUserByUserId',
    'getUserByEmailAndPassword',
    'getActiveUserByUserId',
  ] as const;
  function invoke(method: (typeof methods)[number]) {
    return method === 'getUserByEmailAndPassword'
      ? repo[method]('test@example.com', 'password', 'system', 'log')
      : repo[method]('user', 'system', 'log');
  }
  describe.each(methods)('%s', (method) => {
    it('mapea auditoria, perfiles y permisos sin exponer password ni campos internos', async () => {
      await expect(invoke(method)).resolves.toEqual({
        ...publicUser,
        profiles: [profile],
        permissions: ['USER_READ'],
      });
      const scopedProfiles = {
        systemId: 'system',
        isActive: true,
        options: { isActive: true },
      };
      if (method === 'getUserByUserId') {
        // Caracteriza la consulta actual: este metodo no aplica systemId ni carga relaciones.
        expect(findOne).toHaveBeenCalledWith({ where: { userId: 'user' } });
      } else {
        expect(findOne).toHaveBeenCalledWith({
          where:
            method === 'getUserByEmailAndPassword'
              ? {
                  email: 'test@example.com',
                  password: 'hashed-password',
                  profiles: scopedProfiles,
                }
              : { userId: 'user', isActive: true, profiles: scopedProfiles },
          relations: { profiles: { options: true } },
        });
      }
      if (method === 'getUserByEmailAndPassword')
        expect(hash).toHaveBeenCalledWith('password');
      else expect(hash).not.toHaveBeenCalled();
    });
    it('devuelve undefined para usuario inexistente', async () => {
      findOne.mockResolvedValue(null);
      await expect(invoke(method)).resolves.toBeUndefined();
    });
    it('envuelve fallos de base de datos', async () => {
      const error = new Error('database unavailable');
      findOne.mockRejectedValue(error);
      await expect(invoke(method)).rejects.toMatchObject({
        name: 'RepositoryError',
        innerError: error,
      });
    });
  });
  it.each([undefined, []])(
    'acepta relaciones de perfiles ausentes o vacias: %j',
    async (profiles) => {
      findOne.mockResolvedValue({ ...entity, profiles });
      await expect(
        repo.getUserByUserId('user', 'system', 'log'),
      ).resolves.toEqual({ ...publicUser, profiles: [], permissions: [] });
    },
  );
  it('combina permisos de varios perfiles y acepta opciones ausentes', async () => {
    entity.profiles.push(
      Object.assign(new ProfileEntity(), { ...profile, profileId: 'second' }),
    );
    entity.profiles.push(
      Object.assign(new ProfileEntity(), {
        ...profile,
        profileId: 'third',
        options: [Object.assign(new OptionEntity(), { code: 'USER_WRITE' })],
      }),
    );
    await expect(
      repo.getActiveUserByUserId('user', 'system', 'log'),
    ).resolves.toMatchObject({
      profiles: [
        profile,
        { ...profile, profileId: 'second' },
        { ...profile, profileId: 'third' },
      ],
      permissions: ['USER_READ', 'USER_WRITE'],
    });
  });
  it('no consulta la base de datos cuando falla el hash', async () => {
    const error = new Error('hash unavailable');
    hash.mockRejectedValue(error);
    await expect(
      repo.getUserByEmailAndPassword('email', 'password', 'system', 'log'),
    ).rejects.toMatchObject({ name: 'RepositoryError', innerError: error });
    expect(findOne).not.toHaveBeenCalled();
  });
});
