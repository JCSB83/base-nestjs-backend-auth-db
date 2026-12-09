import { Injectable, Logger } from "@nestjs/common";
import { TypeOrmRepository } from "./typeorm.repository";
import { ISystemRepository } from "@/modules/auth-db/domain/repositories/system.repository.interface";
import { DataSource, Repository } from "typeorm";
import { InjectDataSource } from "@nestjs/typeorm";
import { AUTH_CONNECTION_NAME } from "@/modules/auth-db/auth-db.constants";
import { SystemEntity } from "../entities/system.entity";
import { RepositoryError } from "@/modules/shared/errors/repository.error";
import { ISystem } from "@/modules/auth-db/domain/models/system.interface";

export const SYSTEM_REPOSITORY = Symbol('SYSTEM_REPOSITORY');

@Injectable()
export class SystemRepository extends TypeOrmRepository implements ISystemRepository {
    private readonly systemRepository: Repository<SystemEntity>

    constructor(@InjectDataSource(AUTH_CONNECTION_NAME) dataSource: DataSource) {
        super(dataSource);
        this.systemRepository = dataSource.manager.getRepository(SystemEntity);
    }

    async getSystemByName(systemName: string, logId: string): Promise<ISystem | undefined> {
        Logger.log(`[${logId}] SystemRepository.getSystemByName`);
        try {
            const systemEntity = await this.systemRepository.findOne({ 
                where: { 
                    name: systemName 
                }
            });
            if (systemEntity === null) {
                return undefined;
            }
            return this.mapToISystem(systemEntity);
        } catch (error: any) {
            throw new RepositoryError('An error occurred while trying to get the system.', error, logId);
        }        
    }

    mapToISystem(systemEntity: SystemEntity): ISystem {
        const system: ISystem = {
            systemId: systemEntity.systemId,
            name: systemEntity.name,
            description: systemEntity.description,
            isActive: systemEntity.isActive,
            createdAt: systemEntity.createdAt,
            createdBy: systemEntity.createdBy,
            updatedAt: systemEntity.updatedAt,
            updatedBy: systemEntity.updatedBy,
            protected: systemEntity.protected
        };
        return system;
    }
}