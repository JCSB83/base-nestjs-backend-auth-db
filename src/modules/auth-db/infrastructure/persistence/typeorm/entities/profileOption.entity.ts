import { Entity, PrimaryColumn } from "typeorm";

@Entity({ name: 'auth_rel_profile_option' })
export class ProfileOptionEntity {
    @PrimaryColumn({ name: 'profile_id', type: 'uuid' })
    profileId!: string;
    @PrimaryColumn({ name: 'option_id', type: 'int' })
    optionId!: number;
}