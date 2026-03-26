// src/follow/entities/follow.entity.ts
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
  Column,
  Unique,
  Index,
} from 'typeorm';
import { User } from 'src/users/entities/user.entity';
import { FollowStatus } from 'utils/constants';

@Entity('follows')
@Unique(['follower', 'following']) // Ensure unique follow relationships
@Index(['follower'])
@Index(['following'])
@Index(['status'])
export class Follow {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  follower: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  following: User;

  @Column({
    type: 'enum',
    enum: FollowStatus,
    default: FollowStatus.PENDING,
  })
  status: FollowStatus;

  @CreateDateColumn()
  createdAt: Date;
}
