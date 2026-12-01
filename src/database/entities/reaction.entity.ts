import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { ReactionType } from './enums';
import type { Comment } from './comment.entity';
import type { User } from './user.entity';

/** Reacción de un usuario a un comentario. Cada usuario tiene como máximo una por comentario. */
@Entity({ name: 'reactions' })
@Unique('uq_reaction_comment_user', ['commentId', 'userId'])
export class Reaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: ReactionType })
  type: ReactionType;

  @Index()
  @Column({ type: 'uuid', name: 'comment_id' })
  commentId: string;

  /** Al eliminar el comentario se eliminan sus reacciones. */
  @ManyToOne('Comment', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'comment_id' })
  comment?: Comment;

  @Index()
  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @ManyToOne('User', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;
}
