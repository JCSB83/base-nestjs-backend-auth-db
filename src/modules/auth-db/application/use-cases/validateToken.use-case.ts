import { Inject, Injectable, Logger } from '@nestjs/common';
import { UseCaseError } from '@/modules/shared/errors/usecase.error';
import { JsonWebTokenError, JwtService, TokenExpiredError } from '@nestjs/jwt';
import { ErrorLevel } from '@/modules/shared/errors/errorLevel.enum';
import { AuthDbConfig } from '../../auth-db.config';
import { ISession } from '../../domain/models/session.interface';
import { IUser } from '../../domain/models/user.interface';
import { USER_REPOSITORY } from '../../infrastructure/persistence/typeorm/repositories/user.repository';
import type { IUserRepository } from '../../domain/repositories/user.repository.interface';
import { SESSION_REPOSITORY } from '../../infrastructure/persistence/typeorm/repositories/session.repository';
import type { ISessionRepository } from '../../domain/repositories/session.repository.inteface';
import type { ISystemRepository } from '../../domain/repositories/system.repository.interface';
import { SYSTEM_REPOSITORY } from '../../infrastructure/persistence/typeorm/repositories/system.repository';

@Injectable()
export class ValidateTokenUseCase {
    constructor(
        private readonly authConfig: AuthDbConfig,
        private readonly jwtService: JwtService,
        @Inject(SYSTEM_REPOSITORY) private readonly systemRepository: ISystemRepository,
        @Inject(SESSION_REPOSITORY) private readonly sessionRepository: ISessionRepository,
        @Inject(USER_REPOSITORY) private readonly userRepository: IUserRepository
    ) {}

    async execute(token: string, logId: string): Promise<{ user: IUser | undefined, session: ISession } | undefined> {
        Logger.log(`[${logId}] ValidateTokenUseCase.execute`);
        let decoded: any = undefined;
        let jti: string;
        try {
            decoded = this.jwtService.verify(token, { secret: this.authConfig.jwtSecret });
            jti = decoded.jti;
        } catch (error: any) {
            if (error instanceof TokenExpiredError) {
                throw new UseCaseError('Token expired', ErrorLevel.Validation, error, logId);
            }
            if (error instanceof JsonWebTokenError) {
                throw new UseCaseError('Invalid token', ErrorLevel.Validation, error, logId);
            }
            throw new UseCaseError('Internal server error', ErrorLevel.Unknown, error, logId);
        }
        try {
            const system = await this.systemRepository.getSystemByName(this.authConfig.systemName, logId);
            if(!system) {
                throw new UseCaseError('System not found', ErrorLevel.Validation, undefined, logId);
            }
            if (!system.isActive) {
                throw new UseCaseError('System is not active', ErrorLevel.Validation, undefined, logId);
            }
            const session = await this.sessionRepository.getSessionByJTI(jti, logId);
            if (session) {
                const user = await this.userRepository.getActiveUserByUserId(decoded.sub, system.systemId, logId);
                return { user, session };
            }
        } catch (error: any) {
            throw new UseCaseError('Internal server error', ErrorLevel.Unknown, error, logId);
        }
    }  
}
