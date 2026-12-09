import { Expose } from "class-transformer";
import { IUser } from "../../domain/models/user.interface";
import { IProfile } from "../../domain/models/profile.interface";

export class UserDto implements IUser {
    @Expose()
    userId!: string;
    @Expose()
    displayName!: string;
    @Expose()
    firstName!: string;
    @Expose()
    lastName?: string;
    @Expose()
    email!: string;
    @Expose()
    phone!: string;
    @Expose()
    isActive!: boolean;
    @Expose()
    createdAt!: Date;
    @Expose()
    createdBy!: string | undefined;
    @Expose()
    updatedAt!: Date | undefined;
    @Expose()
    updatedBy!: string | undefined;
    @Expose()
    profileId!: string;
    @Expose()
    profiles!: IProfile[];
    @Expose()
    permissions!: string[];
}