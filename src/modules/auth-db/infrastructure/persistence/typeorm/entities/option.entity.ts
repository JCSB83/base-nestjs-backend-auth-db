import { Column, Entity, ManyToMany, PrimaryColumn } from 'typeorm';
import { ProfileEntity } from './profile.entity';

@Entity({ name: 'auth_sys_option' })
export class OptionEntity {
  @PrimaryColumn({ name: 'option_id', type: 'int' })
  optionId!: number;
  @Column({ name: 'code', length: 50, nullable: false })
  code!: string;
  @Column({ name: 'name', length: 50, nullable: false })
  name!: string;
  @Column({ name: 'description', length: 100, nullable: true })
  description?: string;
  @Column({ name: 'is_active', type: 'boolean', nullable: false })
  isActive!: boolean;
  @Column({ name: 'system_id', type: 'uuid', nullable: true })
  systemId!: string;

  @ManyToMany(() => OptionEntity, option => option.profiles)
  profiles!: ProfileEntity[];
}
