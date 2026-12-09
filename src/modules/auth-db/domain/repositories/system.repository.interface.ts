import { ISystem } from "../models/system.interface";

export interface ISystemRepository {
    getSystemByName(systemName: string, logId: string): Promise<ISystem | undefined>;
}