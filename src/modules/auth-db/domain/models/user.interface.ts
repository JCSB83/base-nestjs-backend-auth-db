import { IProfile } from "./profile.interface";

export interface IUser {
    userId: string;
    displayName: string;
    firstName: string;
    lastName?: string;
    email: string;
    phone: string;
    isActive: boolean;
    createdAt: Date;
    createdBy: string | undefined;
    updatedAt: Date | undefined;
    updatedBy: string | undefined;
    profiles: IProfile[];
    permissions: string[];
}