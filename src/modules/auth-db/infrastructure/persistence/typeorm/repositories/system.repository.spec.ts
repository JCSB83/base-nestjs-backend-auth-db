import { Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SystemRepository } from './system.repository';
import { SystemEntity } from '../entities/system.entity';

describe('SystemRepository', () => {
  const system = Object.assign(new SystemEntity(), {
    systemId: 'system',
    name: 'base',
    description: 'Base system',
    isActive: true,
    createdAt: new Date('2026-01-01'),
    createdBy: 'creator',
    updatedAt: new Date('2026-02-01'),
    updatedBy: 'editor',
    protected: true,
  });
  let findOne: jest.Mock;
  let repo: SystemRepository;
  beforeEach(() => {
    jest.spyOn(Logger, 'log').mockImplementation(() => undefined);
    jest.spyOn(Logger, 'error').mockImplementation(() => undefined);
    findOne = jest.fn().mockResolvedValue(system);
    repo = new SystemRepository({
      manager: { getRepository: jest.fn().mockReturnValue({ findOne }) },
    } as unknown as DataSource);
  });
  afterEach(() => jest.restoreAllMocks());
  it('consulta por nombre y devuelve el modelo sin campos internos', async () => {
    findOne.mockResolvedValue({ ...system, internal: 'private' });
    await expect(repo.getSystemByName('base', 'log')).resolves.toEqual({
      ...system,
    });
    expect(findOne).toHaveBeenCalledWith({ where: { name: 'base' } });
  });
  it('devuelve undefined cuando no existe', async () => {
    findOne.mockResolvedValue(null);
    await expect(
      repo.getSystemByName('missing', 'log'),
    ).resolves.toBeUndefined();
  });
  it('preserva el estado inactivo y los campos opcionales ausentes', () => {
    const inactive = Object.assign(new SystemEntity(), {
      systemId: 'inactive',
      name: 'inactive',
      isActive: false,
      protected: false,
    });
    expect(repo.mapToISystem(inactive)).toEqual({ ...inactive });
  });
  it('envuelve el fallo de lectura', async () => {
    const error = new Error('database unavailable');
    findOne.mockRejectedValue(error);
    await expect(repo.getSystemByName('base', 'log')).rejects.toMatchObject({
      name: 'RepositoryError',
      innerError: error,
    });
  });
});
