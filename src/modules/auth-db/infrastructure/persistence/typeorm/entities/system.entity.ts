import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity({ name: 'auth_mae_system' })
export class SystemEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'system_id' })
    systemId!: string;
    @Column({ name: 'name', length: 50, nullable: false, unique: true })
    name!: string;
    @Column({ name: 'description', length: 100, nullable: true })
    description?: string;
    @Column({ name: 'is_active', type: 'boolean', nullable: false })
    isActive!: boolean;
    @Column({ name: 'created_at', type: 'timestamptz', nullable: false })
    createdAt!: Date;
    @Column({ name: 'created_by', type: 'uuid', nullable: true })
    createdBy?: string;
    @Column({ name: 'updated_at', type: 'timestamptz', nullable: true })
    updatedAt?: Date;
    @Column({ name: 'updated_by', type: 'uuid', nullable: true })
    updatedBy?: string;
    @Column({ name: 'protected', type: 'boolean', nullable: false })
    protected!: boolean;
}