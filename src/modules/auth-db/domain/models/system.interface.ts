export interface ISystem {
    systemId: string;
    name: string;
    description?: string;
    isActive: boolean;
    createdAt: Date;
    createdBy?: string;
    updatedAt?: Date;
    updatedBy?: string;
    protected: boolean;    
}