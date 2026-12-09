import { IUser } from "../models/user.interface";

export interface IUserRepository {
    getUserByUserId(userId: string, systemId: string, logId: string): Promise<IUser | undefined>;
    getUserByEmailAndPassword(email: string, password: string, systemId: string, logId: string): Promise<IUser | undefined>;
    getActiveUserByUserId(userId: string, systemId: string, logId: string): Promise<IUser | undefined>;
}