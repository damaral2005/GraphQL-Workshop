import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Gender } from './enums';
import type { Grade } from './grade.entity';

/**
 * Estudiante. Traducción de la entidad `Student` de la API REST del curso
 * (profe-gus/2026-2-nestjs-postgres) con sus mismos campos.
 */
@Entity({ name: 'students' })
export class Student {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'int' })
  age: number;

  @Column({ type: 'varchar', length: 254, unique: true })
  email: string;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive: boolean;

  @Column({ type: 'enum', enum: Gender })
  gender: Gender;

  @Column({ type: 'text', array: true, name: 'favorite_subjects', default: () => "'{}'" })
  favoriteSubjects: string[];

  /** Generado: nombre (o apodo dado) en minúsculas, espacios → "_", más la edad. */
  @Column({ type: 'varchar', length: 130, unique: true })
  nickname: string;

  /** Las notas se crean y actualizan junto con el estudiante. */
  @OneToMany('Grade', (grade: Grade) => grade.student, { cascade: true })
  grades?: Grade[];

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;
}
