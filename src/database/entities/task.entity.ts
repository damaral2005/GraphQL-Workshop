import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TaskPriority, TaskStatus } from './enums';
import type { Project } from './project.entity';
import type { User } from './user.entity';
import type { Comment } from './comment.entity';

/** Tarea (módulo 2). Se vincula a un proyecto y opcionalmente a un usuario asignado. */
@Entity({ name: 'tasks' })
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'enum', enum: TaskStatus, default: TaskStatus.TODO })
  status: TaskStatus;

  @Column({ type: 'enum', enum: TaskPriority, default: TaskPriority.MEDIUM })
  priority: TaskPriority;

  @Column({ type: 'timestamptz', name: 'due_date', nullable: true })
  dueDate: Date | null;

  @Index()
  @Column({ type: 'uuid', name: 'project_id' })
  projectId: string;

  /** Al eliminar el proyecto se eliminan sus tareas. */
  @ManyToOne('Project', (project: Project) => project.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project?: Project;

  @Index()
  @Column({ type: 'uuid', name: 'assignee_id', nullable: true })
  assigneeId: string | null;

  /** Si se elimina el usuario asignado, la tarea queda sin asignar. */
  @ManyToOne('User', (user: User) => user.assignedTasks, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assignee_id' })
  assignee?: User | null;

  @OneToMany('Comment', (comment: Comment) => comment.task)
  comments?: Comment[];

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;
}
