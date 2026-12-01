import { ILike, Not, type EntityManager, type FindOptionsWhere, type Repository } from 'typeorm';
import { Grade, Role, Student } from '../database/entities';
import { seedStudents } from '../database/seed-students.data';
import { ConflictError, NotFoundError } from '../errors';
import {
  createStudentSchema,
  paginationSchema,
  studentFilterSchema,
  updateStudentSchema,
  uuidSchema,
  validate,
  validateId,
} from '../validation/schemas';
import { requireAuth, requireRole } from '../auth/guards';
import type { GraphQLContext } from '../graphql/context';

/**
 * Estudiantes y notas: traducción a GraphQL del recurso REST `/student` y del
 * `/seed` de la API del curso (profe-gus/2026-2-nestjs-postgres).
 *
 * | REST                       | GraphQL               | Acceso            |
 * |----------------------------|-----------------------|-------------------|
 * | GET    /student?limit&skip | query students        | Autenticado       |
 * | GET    /student/:term      | query student(term)   | Autenticado       |
 * | POST   /student            | mutation createStudent| Autenticado       |
 * | PATCH  /student/:id        | mutation updateStudent| Autenticado       |
 * | DELETE /student/:id        | mutation deleteStudent| SUPERADMIN        |
 * | GET    /seed               | mutation seedStudents | SUPERADMIN        |
 */
export class StudentService {
  private readonly students: Repository<Student>;

  constructor(private readonly ctx: GraphQLContext) {
    this.students = ctx.dataSource.getRepository(Student);
  }

  /**
   * Apodo como en la API REST: base (apodo enviado o nombre) en minúsculas,
   * espacios por "_", seguida de la edad. Ej.: "Juan Pablo", 34 → "juan_pablo34".
   */
  static buildNickname(base: string, age: number): string {
    return `${base.trim().toLowerCase().replace(/\s+/g, '_')}${age}`;
  }

  async list(filter: unknown, pagination: unknown): Promise<Student[]> {
    requireAuth(this.ctx);
    const f = validate(studentFilterSchema, filter);
    const page = validate(paginationSchema, pagination);

    const base: FindOptionsWhere<Student> = {};
    if (f?.isActive != null) base.isActive = f.isActive;
    if (f?.gender) base.gender = f.gender;
    const where = f?.search
      ? (['name', 'nickname', 'email'] as const).map((field) => ({ ...base, [field]: ILike(`%${f.search}%`) }))
      : base;

    return this.students.find({ where, order: { name: 'ASC' }, take: page.limit, skip: page.offset });
  }

  /** Busca por id (UUID), nombre (sin distinguir mayúsculas) o apodo, como GET /student/:term. */
  async findByTerm(term: string): Promise<Student> {
    requireAuth(this.ctx);
    const value = term.trim();
    let student: Student | null;
    if (uuidSchema.safeParse(value).success) {
      student = await this.students.findOneBy({ id: value });
    } else {
      student = await this.students
        .createQueryBuilder('s')
        .where('LOWER(s.name) = LOWER(:term) OR s.nickname = LOWER(:term)', { term: value })
        .orderBy('s.created_at', 'ASC')
        .getOne();
    }
    if (!student) throw new NotFoundError('Estudiante', value);
    return student;
  }

  async create(input: unknown): Promise<Student> {
    requireAuth(this.ctx);
    const data = validate(createStudentSchema, input);
    const nickname = StudentService.buildNickname(data.nickname ?? data.name, data.age);
    await this.assertAvailable(data.email, nickname);

    const student = this.students.create({
      name: data.name,
      age: data.age,
      email: data.email,
      isActive: data.isActive,
      gender: data.gender,
      favoriteSubjects: data.favoriteSubjects,
      nickname,
      grades: data.grades.map((g) => this.ctx.dataSource.getRepository(Grade).create(g)),
    });
    const saved = await this.students.save(student);
    delete saved.grades; // se resuelven con el DataLoader
    return saved;
  }

  /**
   * Actualiza datos y combina notas por asignatura (como `updateV2` de la API
   * REST): las asignaturas existentes cambian de nota y las nuevas se agregan.
   * Todo ocurre en una transacción.
   */
  async update(id: string, input: unknown): Promise<Student> {
    requireAuth(this.ctx);
    const data = validate(updateStudentSchema, input);
    const studentId = validateId(id);

    const saved = await this.ctx.dataSource.transaction(async (manager) => {
      const student = await manager.findOneBy(Student, { id: studentId });
      if (!student) throw new NotFoundError('Estudiante', studentId);

      const oldAge = student.age;
      if (data.name) student.name = data.name;
      if (data.age) student.age = data.age;
      if (data.email && data.email !== student.email) student.email = data.email;
      if (data.isActive !== undefined) student.isActive = data.isActive;
      if (data.gender) student.gender = data.gender;
      if (data.favoriteSubjects) student.favoriteSubjects = data.favoriteSubjects;

      // El apodo se recalcula si cambia el apodo, el nombre o la edad.
      if (data.nickname || data.name || data.age) {
        const base =
          data.nickname ??
          data.name ??
          (student.nickname.endsWith(String(oldAge)) ? student.nickname.slice(0, -String(oldAge).length) : student.nickname);
        student.nickname = StudentService.buildNickname(base, student.age);
      }
      await this.assertAvailable(student.email, student.nickname, student.id, manager);

      await manager.save(Student, student);
      if (data.grades) await this.mergeGrades(manager, student.id, data.grades);
      return student;
    });

    this.ctx.loaders.gradesByStudentId.clear(saved.id);
    return saved;
  }

  async delete(id: string): Promise<{ id: string; success: boolean; message: string }> {
    requireRole(this.ctx, Role.SUPERADMIN);
    const student = await this.students.findOneBy({ id: validateId(id) });
    if (!student) throw new NotFoundError('Estudiante', id);
    await this.students.delete({ id: student.id });
    return { id: student.id, success: true, message: `Estudiante ${student.name} eliminado junto con sus notas` };
  }

  /** Igual que GET /seed: elimina todos los estudiantes y carga los iniciales. */
  async seed(): Promise<{ message: string; studentsCreated: number }> {
    requireRole(this.ctx, Role.SUPERADMIN);
    const count = await this.ctx.dataSource.transaction((manager) => StudentService.loadSeed(manager));
    return { message: 'SEED EXECUTED', studentsCreated: count };
  }

  /** Reemplaza todos los estudiantes por los del seed. Reutilizado por el seed de demostración. */
  static async loadSeed(manager: EntityManager): Promise<number> {
    await manager.createQueryBuilder().delete().from(Student).execute();
    const students = seedStudents.map((s) =>
      manager.create(Student, {
        ...s,
        nickname: StudentService.buildNickname(s.name, s.age),
        grades: s.grades.map((g) => manager.create(Grade, g)),
      }),
    );
    await manager.save(Student, students);
    return students.length;
  }

  private async mergeGrades(
    manager: EntityManager,
    studentId: string,
    grades: { subject: string; grade: number }[],
  ): Promise<void> {
    const current = await manager.findBy(Grade, { studentId });
    for (const incoming of grades) {
      const existing = current.find((g) => g.subject.toLowerCase() === incoming.subject.toLowerCase());
      if (existing) {
        existing.grade = incoming.grade;
      } else {
        current.push(manager.create(Grade, { studentId, subject: incoming.subject, grade: incoming.grade }));
      }
    }
    await manager.save(Grade, current);
  }

  private async assertAvailable(email: string, nickname: string, exceptId?: string, manager?: EntityManager) {
    const repo = manager ? manager.getRepository(Student) : this.students;
    const notSelf = exceptId ? { id: Not(exceptId) } : {};
    if (await repo.existsBy({ email, ...notSelf })) {
      throw new ConflictError('Ya existe un estudiante con ese correo', 'email');
    }
    if (await repo.existsBy({ nickname, ...notSelf })) {
      throw new ConflictError(`Ya existe un estudiante con el apodo "${nickname}"; envía otro nickname`, 'nickname');
    }
  }
}
