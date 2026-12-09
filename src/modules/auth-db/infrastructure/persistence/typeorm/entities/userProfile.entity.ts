import { Entity, PrimaryColumn } from "typeorm";

@Entity({ name: 'auth_rel_user_profile' })
export class UserProfileEntity {
    @PrimaryColumn({ name: 'user_id', type: 'uuid' })
    userId!: string;
    @PrimaryColumn({ name: 'profile_id', type: 'uuid' })
    profileId!: string;
}