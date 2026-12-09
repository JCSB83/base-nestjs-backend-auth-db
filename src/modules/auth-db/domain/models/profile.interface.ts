export interface IProfile {
    profileId: string;
    name: string;
    description?: string;
    isInternal: boolean;
    isActive: boolean;
    createdAt: Date;
    createdBy: string | undefined;
    updatedAt: Date | undefined;
    updatedBy: string | undefined;
    protected: boolean;
    systemId: string;
}