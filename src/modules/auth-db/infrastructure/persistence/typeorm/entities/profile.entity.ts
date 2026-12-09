import { Column, Entity, JoinTable, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { OptionEntity } from './option.entity';

@Entity({ name: 'auth_mae_profile' })
export class ProfileEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'profile_id' })
  profileId!: string;
  @Column({ name: 'name', length: 50, nullable: false, unique: true })
  name!: string;
  @Column({ name: 'description', length: 100, nullable: true })
  description?: string;
  @Column({ name: 'is_internal', type: 'boolean', nullable: false })
  isInternal!: boolean;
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
  @Column({ name: 'system_id', type: 'uuid', nullable: true })
  systemId!: string;

  @ManyToMany(() => OptionEntity)
  @JoinTable({
    name: 'auth_rel_profile_option',
    joinColumn: {
      name: 'profile_id',
      referencedColumnName: 'profileId'
    },
    inverseJoinColumn: {
      name: 'option_id',
      referencedColumnName: 'optionId'
    }
  })
  options!: Array<OptionEntity>;
}
