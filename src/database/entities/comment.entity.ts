import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Task } from './task.entity';
import type { User } from './user.entity';

/** Comentario de un usuario sobre una tarea. */
@Entity({ name: 'comments' })
export class Comment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  content: string;

  @Index()
  @Column({ type: 'uuid', name: 'task_id' })
  taskId: string;

  /** Al eliminar la tarea se eliminan sus comentarios. */
  @ManyToOne('Task', (task: Task) => task.comments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'task_id' })
  task?: Task;

  @Index()
  @Column({ type: 'uuid', name: 'author_id' })
  authorId: string;

  @ManyToOne('User', (user: User) => user.comments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id' })
  author?: User;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;
}
