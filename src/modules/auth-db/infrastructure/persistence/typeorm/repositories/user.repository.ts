import { Injectable, Logger } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { UserEntity } from "../entities/user.entity";
import { DataSource, Repository } from "typeorm";
import { RepositoryError } from "@/modules/shared/errors/repository.error";
import { TypeOrmRepository } from "./typeorm.repository";
import { AUTH_CONNECTION_NAME } from "@/modules/auth-db/auth-db.constants";
import { IUserRepository } from "@/modules/auth-db/domain/repositories/user.repository.interface";
import { IUser } from "@/modules/auth-db/domain/models/user.interface";
import { OptionRepository } from "./option.repository";
import { Utils } from "../../../utils/utils";
import { IProfile } from "@/modules/auth-db/domain/models/profile.interface";

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

@Injectable()
export class UserRepository extends TypeOrmRepository implements IUserRepository {
    private readonly userRepository: Repository<UserEntity>

    constructor(@InjectDataSource(AUTH_CONNECTION_NAME) dataSource: DataSource,
                private readonly optionRepository: OptionRepository) {
        super(dataSource);
        this.userRepository = dataSource.manager.getRepository(UserEntity);
    }

    async getUserByUserId(userId: string, systemId: string, logId: string): Promise<IUser | undefined> {
        Logger.log(`[${logId}] UserRepository.getUserByUserId`);
        try {
            const userEntity = await this.userRepository.findOne({ 
                where: { 
                    userId: userId,
                },
            });
            if (userEntity === null) {
                return undefined;
            }
            return this.mapToIUser(userEntity);
        } catch (error: any) {
            throw new RepositoryError('An error occurred while trying to get the user.', error, logId);
        }
    }
    
    async getUserByEmailAndPassword(email: string, password: string, systemId: string, logId: string): Promise<IUser | undefined> {
        Logger.log(`[${logId}] UserRepository.getUserByEmailAndPassword`);
        try {
            const passwordHash = await Utils.createHash(password);
            const userEntity = await this.userRepository.findOne({ 
                where: { 
                    email: email, 
                    password: passwordHash,
                    profiles: {
                        systemId: systemId,
                        isActive: true,
                        options: {
                            isActive: true
                        },
                    },
                },
                relations: {
                    profiles: {
                        options: true,
                    }
                }
            });
            if (userEntity === null) {
                return undefined;
            }
            return this.mapToIUser(userEntity);
        } catch (error: any) {
            throw new RepositoryError('An error occurred while trying to get the user.', error, logId);
        }
    }    

    async getActiveUserByUserId(userId: string, systemId: string, logId: string): Promise<IUser | undefined> {
        Logger.log(`[${logId}] UserRepository.getActiveUserByUserId`);
        try {
            const userEntity = await this.userRepository.findOne({ 
                where: { 
                    userId: userId,
                    isActive: true,
                    profiles: {
                        systemId: systemId,
                        isActive: true,
                        options: {
                            isActive: true
                        },
                    },
                },
                relations: {
                    profiles: {
                        options: true,
                    },
                },
            });
            if (userEntity === null) {
                return undefined;
            }
            return this.mapToIUser(userEntity);
        } catch (error: any) {
            throw new RepositoryError('An error occurred while trying to get the user.', error, logId);
        }
    }

    private mapToIUser(userEntity: UserEntity): IUser {
        const iUser: IUser = {
            userId: userEntity.userId,
            displayName: userEntity.displayName,
            firstName: userEntity.firstName,
            lastName: userEntity.lastName,
            email: userEntity.email,
            phone: userEntity.phone,
            isActive: userEntity.isActive,
            createdAt: userEntity.createdAt,
            createdBy: userEntity.createdBy,
            updatedAt: userEntity.updatedAt,
            updatedBy: userEntity.updatedBy,
            profiles: new Array<IProfile>(),
            permissions: new Array<string>()
        };
        for (const profile of userEntity.profiles ?? []) {
            const iProfile: IProfile = {
                profileId: profile.profileId,
                name: profile.name,
                description: profile.description,
                isInternal: profile.isInternal,
                isActive: profile.isActive,
                createdAt: profile.createdAt,
                createdBy: profile.createdBy,
                updatedAt: profile.updatedAt,
                updatedBy: profile.updatedBy,
                protected: profile.protected,
                systemId: profile.systemId
            };
            for (const option of profile.options ?? []) {
                iUser.permissions.push(option.code);
            }
            iUser.profiles.push(iProfile);
        }
        return iUser;
    }
}