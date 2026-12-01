import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import type { Student } from './student.entity';

/** Nota de un estudiante en una asignatura (una por asignatura). */
@Entity({ name: 'grades' })
@Unique('uq_grade_student_subject', ['studentId', 'subject'])
export class Grade {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80 })
  subject: string;

  /** Escala de 0 a 5, como en los datos de la API REST original. */
  @Column({ type: 'int' })
  grade: number;

  @Index()
  @Column({ type: 'uuid', name: 'student_id' })
  studentId: string;

  /** Al eliminar el estudiante se eliminan sus notas. */
  @ManyToOne('Student', (student: Student) => student.grades, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student?: Student;
}
