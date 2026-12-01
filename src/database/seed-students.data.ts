import { Gender } from './entities/enums';

/** Datos de un estudiante del seed, con la misma forma que el input createStudent. */
export interface SeedStudent {
  name: string;
  age: number;
  email: string;
  isActive: boolean;
  gender: Gender;
  favoriteSubjects: string[];
  grades: { subject: string; grade: number }[];
}

/**
 * Estudiantes iniciales: los mismos 40 del seed de la API REST del curso
 * (profe-gus/2026-2-nestjs-postgres, src/seed/data/seed-student.data.ts).
 * Formato compacto: [nombre, edad, activo, género, [asignatura, nota], [asignatura, nota]].
 * Las dos asignaturas son también las favoritas, y el correo se deriva del
 * nombre (minúsculas, espacios → ".") igual que en el seed original.
 */
type Row = [string, number, boolean, Gender, [string, number], [string, number]];

const { MALE: M, FEMALE: F, OTHER: O } = Gender;

const rows: Row[] = [
  ['Gus', 21, true, M, ['P.E', 5], ['Physics', 5]],
  ['Valentina', 33, true, F, ['Programming', 5], ['Biology', 5]],
  ['Alejandro', 20, false, M, ['Biology', 1], ['P.E', 5]],
  ['Daniela', 28, true, F, ['P.E', 1], ['Chemistry', 4]],
  ['Samuel', 34, true, M, ['History', 3], ['Physics', 4]],
  ['Isabella', 27, true, F, ['English', 5], ['Math', 5]],
  ['Jonathan', 18, true, M, ['Physics', 5], ['English', 3]],
  ['Leidy', 20, true, F, ['English', 4], ['Physics', 4]],
  ['Miguel', 34, true, M, ['Biology', 1], ['Programming', 4]],
  ['Sofia', 31, true, F, ['Biology', 5], ['Chemistry', 3]],
  ['Santiago', 25, true, M, ['Biology', 5], ['History', 1]],
  ['Mariana', 31, true, F, ['Math', 5], ['English', 1]],
  ['Sebastian', 33, true, M, ['Biology', 1], ['P.E', 4]],
  ['Camila', 35, true, F, ['History', 4], ['Biology', 3]],
  ['Mateo', 24, true, M, ['Biology', 4], ['Programming', 4]],
  ['Valeria', 32, true, F, ['History', 1], ['Math', 2]],
  ['Nicolas', 33, true, M, ['Biology', 2], ['Physics', 3]],
  ['Gabriela', 19, true, F, ['Biology', 4], ['Programming', 5]],
  ['Juan Pablo', 34, true, M, ['English', 1], ['Chemistry', 4]],
  ['Luciana', 26, true, F, ['Physics', 4], ['Chemistry', 1]],
  ['Andres', 22, true, M, ['English', 2], ['Math', 4]],
  ['Paula', 35, true, F, ['Math', 1], ['Biology', 4]],
  ['Felipe', 21, true, M, ['P.E', 2], ['History', 2]],
  ['Natalia', 18, true, F, ['History', 3], ['English', 2]],
  ['Diego', 25, true, M, ['Biology', 2], ['English', 5]],
  ['Laura', 20, true, F, ['Physics', 5], ['History', 3]],
  ['Tomas', 34, true, M, ['Physics', 5], ['P.E', 3]],
  ['Manuela', 18, true, F, ['Physics', 2], ['History', 4]],
  ['David', 29, true, M, ['Programming', 1], ['Math', 3]],
  ['Sara', 28, true, F, ['Math', 5], ['Biology', 4]],
  ['Carlos', 32, true, M, ['Biology', 1], ['Physics', 4]],
  ['Juliana', 24, true, F, ['Physics', 5], ['P.E', 5]],
  ['Esteban', 20, true, M, ['English', 5], ['Chemistry', 2]],
  ['Antonia', 35, true, F, ['Math', 2], ['P.E', 1]],
  ['Emilio', 18, false, M, ['Math', 2], ['Chemistry', 4]],
  ['Catalina', 23, true, F, ['Chemistry', 5], ['Programming', 2]],
  ['Alex', 35, true, O, ['Physics', 3], ['Chemistry', 4]],
  ['Ariel', 29, true, O, ['P.E', 3], ['Chemistry', 2]],
  ['Sam', 32, true, O, ['Biology', 4], ['Chemistry', 3]],
  ['Robin', 34, true, O, ['Biology', 1], ['Chemistry', 5]],
];

export const seedStudents: SeedStudent[] = rows.map(([name, age, isActive, gender, ...grades]) => ({
  name,
  age,
  email: `${name.toLowerCase().replace(/ /g, '.')}@gmail.com`,
  isActive,
  gender,
  favoriteSubjects: grades.map(([subject]) => subject),
  grades: grades.map(([subject, grade]) => ({ subject, grade })),
}));
