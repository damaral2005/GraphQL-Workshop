import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Role } from './enums';
import type { Project } from './project.entity';
import type { Task } from './task.entity';
import type { Comment } from './comment.entity';

/** Usuario del sistema. La contraseña solo se guarda como hash bcrypt. */
@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 254, unique: true })
  email: string;

  /** Hash bcrypt; nunca se expone en el esquema GraphQL. */
  @Column({ type: 'varchar', length: 100, name: 'password_hash' })
  passwordHash: string;

  @Column({ type: 'enum', enum: Role, default: Role.REGULAR })
  role: Role;

  @OneToMany('Project', (project: Project) => project.owner)
  projects?: Project[];

  @OneToMany('Task', (task: Task) => task.assignee)
  assignedTasks?: Task[];

  @OneToMany('Comment', (comment: Comment) => comment.author)
  comments?: Comment[];

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;
}
