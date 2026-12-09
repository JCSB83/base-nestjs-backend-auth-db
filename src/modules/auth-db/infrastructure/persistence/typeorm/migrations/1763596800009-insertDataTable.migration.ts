import { Between, MigrationInterface, QueryRunner } from 'typeorm';
import { ProfileEntity } from '../entities/profile.entity';
import { OptionEntity } from '../entities/option.entity';
import { UserEntity } from '../entities/user.entity';
import { OptionCode } from '../enums/optionCode.enum';
import { Utils } from '../../../utils/utils';
import { SystemEntity } from '../entities/system.entity';
import { ProfileOptionEntity } from '../entities/profileOption.entity';
import { UserProfileEntity } from '../entities/userProfile.entity';

export class InsertDataTableMigration1763596800009 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        const systemInsertResult = await queryRunner.manager.insert(SystemEntity, [{
            name: 'base',
            description: undefined,
            isActive: true,
            createdAt: new Date(),
            createdBy: undefined,
            updatedAt: undefined,
            updatedBy: undefined,
            protected: true
        }]);

        const systemId = systemInsertResult.identifiers[0].systemId;
        await queryRunner.manager.insert(OptionEntity, [
            { optionId: 1, code: OptionCode.SYSTEM_CREATE, name: 'System create', description: '', isActive: true, systemId: systemId },
            { optionId: 2, code: OptionCode.SYSTEM_READ, name: 'System read', description: '', isActive: true, systemId: systemId },
            { optionId: 3, code: OptionCode.SYSTEM_UPDATE, name: 'System update', description: '', isActive: true, systemId: systemId },
            { optionId: 4, code: OptionCode.SYSTEM_DELETE, name: 'System delete', description: '', isActive: true, systemId: systemId },
            { optionId: 5, code: OptionCode.SYSTEM_SEARCH, name: 'System search', description: '', isActive: true, systemId: systemId },
            { optionId: 6, code: OptionCode.USER_CREATE, name: 'User create', description: '', isActive: true, systemId: systemId },
            { optionId: 7, code: OptionCode.USER_READ, name: 'User read', description: '', isActive: true, systemId: systemId },
            { optionId: 8, code: OptionCode.USER_UPDATE, name: 'User update', description: '', isActive: true, systemId: systemId },
            { optionId: 9, code: OptionCode.USER_DELETE, name: 'User delete', description: '', isActive: true, systemId: systemId },
            { optionId: 10, code: OptionCode.USER_SEARCH, name: 'User search', description: '', isActive: true, systemId: systemId },
            { optionId: 11, code: OptionCode.PROFILE_CREATE, name: 'Profile create', description: '', isActive: true, systemId: systemId },
            { optionId: 12, code: OptionCode.PROFILE_READ, name: 'Profile read', description: '', isActive: true, systemId: systemId },
            { optionId: 13, code: OptionCode.PROFILE_UPDATE, name: 'Profile update', description: '', isActive: true, systemId: systemId },
            { optionId: 14, code: OptionCode.PROFILE_DELETE, name: 'Profile delete', description: '', isActive: true, systemId: systemId },
            { optionId: 15, code: OptionCode.PROFILE_SEARCH, name: 'Profile search', description: '', isActive: true, systemId: systemId },
        ]);

        const profileInsertResult = await queryRunner.manager.insert(ProfileEntity, [{
            name: 'admin',
            description: undefined,
            isInternal: true,
            isActive: true,
            createdAt: new Date(),
            createdBy: undefined,
            updatedAt: undefined,
            updatedBy: undefined,
            protected: true,
            systemId: systemId
        }]);

        const profileId = profileInsertResult.identifiers[0].profileId;
        await queryRunner.manager.insert(ProfileOptionEntity, [
            { profileId, optionId: 1 },
            { profileId, optionId: 2 },
            { profileId, optionId: 3 },
            { profileId, optionId: 4 },
            { profileId, optionId: 5 },
            { profileId, optionId: 6 },
            { profileId, optionId: 7 },
            { profileId, optionId: 8 },
            { profileId, optionId: 9 },
            { profileId, optionId: 10 },
            { profileId, optionId: 11 },
            { profileId, optionId: 12 },
            { profileId, optionId: 13 },
            { profileId, optionId: 14 },
            { profileId, optionId: 15 },
        ]);

        const password = await Utils.createHash('password123');
        const userInsertResult = await queryRunner.manager.insert(UserEntity, [
            {
                displayName: 'admin',
                password: password,
                firstName: 'Admin',
                lastName: '',
                email: 'admin@base.com',
                phone: '55555555',
                isActive: true,
                createdAt: new Date(),
                protected: true
            },
        ]);

        const userId = userInsertResult.identifiers[0].userId;
        await queryRunner.manager.insert(UserProfileEntity, [
            {
                userId,
                profileId
            }
        ]);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const system = await queryRunner.manager.findOne(SystemEntity, { where: { name: 'base' } });
       
        await queryRunner.manager.delete(ProfileOptionEntity, { optionId: Between(1, 15) });
        await queryRunner.manager.delete(OptionEntity, { optionId: Between(1, 15) });
        await queryRunner.manager.delete(UserEntity, { email: 'admin@base.com' });
        await queryRunner.manager.delete(ProfileEntity, { name: 'admin' });
        await queryRunner.manager.delete(SystemEntity, { name: 'base' });
    }
}