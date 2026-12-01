import { z } from 'zod';
import { ValidationError } from '../errors';
import { Gender, ProjectStatus, ReactionType, Role, TaskPriority, TaskStatus } from '../database/entities';

/**
 * Esquemas de validación de entrada (zod). GraphQL valida tipos y
 * obligatoriedad; aquí se validan reglas de negocio: formatos, longitudes,
 * contraseñas robustas, etc. También normalizan (trim, minúsculas).
 */

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} debe tener al menos ${min} caracteres`)
    .max(max, `${label} debe tener como máximo ${max} caracteres`);

export const uuidSchema = z.uuid('Debe ser un UUID válido');

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Correo electrónico inválido').max(254, 'Correo demasiado largo'));

const passwordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña debe tener como máximo 72 caracteres')
  .regex(/[a-z]/, 'La contraseña debe incluir una letra minúscula')
  .regex(/[A-Z]/, 'La contraseña debe incluir una letra mayúscula')
  .regex(/\d/, 'La contraseña debe incluir un número');

const nameSchema = trimmed(2, 100, 'El nombre');
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} debe tener como máximo ${max} caracteres`)
    .nullish()
    .transform((v) => (v === '' ? null : v));

/** Rechaza `null` explícito en campos que no admiten borrarse. */
const notNull = <T extends z.ZodTypeAny>(schema: T) =>
  schema.optional().nullable().refine((v) => v !== null, 'No puede ser null');

// ---------- Autenticación y usuarios ----------

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

export const createUserSchema = registerSchema.extend({
  role: z.enum(Role).nullish().transform((v) => v ?? Role.REGULAR),
});

export const updateUserSchema = z
  .object({
    name: notNull(nameSchema),
    email: notNull(emailSchema),
    password: notNull(passwordSchema),
    role: notNull(z.enum(Role)),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Debes enviar al menos un campo para actualizar');

export const userFilterSchema = z
  .object({
    search: z.string().trim().max(100).nullish(),
    role: z.enum(Role).nullish(),
  })
  .nullish();

// ---------- Proyectos ----------

export const createProjectSchema = z.object({
  name: trimmed(3, 120, 'El nombre del proyecto'),
  description: optionalText(2000, 'La descripción'),
  status: z.enum(ProjectStatus).nullish().transform((v) => v ?? ProjectStatus.PLANNED),
  ownerId: uuidSchema.nullish(),
});

export const updateProjectSchema = z
  .object({
    name: notNull(trimmed(3, 120, 'El nombre del proyecto')),
    description: optionalText(2000, 'La descripción'),
    status: notNull(z.enum(ProjectStatus)),
    ownerId: notNull(uuidSchema),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Debes enviar al menos un campo para actualizar');

export const projectFilterSchema = z
  .object({
    status: z.enum(ProjectStatus).nullish(),
    search: z.string().trim().max(120).nullish(),
    ownerId: uuidSchema.nullish(),
  })
  .nullish();

// ---------- Tareas ----------

const dueDateSchema = z
  .date('Fecha inválida')
  .nullish()
  .refine((d) => d == null || !Number.isNaN(d.getTime()), 'Fecha inválida');

export const createTaskSchema = z.object({
  projectId: uuidSchema,
  title: trimmed(3, 150, 'El título'),
  description: optionalText(5000, 'La descripción'),
  status: z.enum(TaskStatus).nullish().transform((v) => v ?? TaskStatus.TODO),
  priority: z.enum(TaskPriority).nullish().transform((v) => v ?? TaskPriority.MEDIUM),
  dueDate: dueDateSchema,
  assigneeId: uuidSchema.nullish(),
});

export const updateTaskSchema = z
  .object({
    title: notNull(trimmed(3, 150, 'El título')),
    description: optionalText(5000, 'La descripción'),
    status: notNull(z.enum(TaskStatus)),
    priority: notNull(z.enum(TaskPriority)),
    dueDate: dueDateSchema,
    assigneeId: uuidSchema.nullish(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Debes enviar al menos un campo para actualizar');

// ---------- Comentarios ----------

const commentContent = trimmed(1, 2000, 'El comentario');

export const createCommentSchema = z.object({ taskId: uuidSchema, content: commentContent });
export const updateCommentSchema = z.object({ content: commentContent });

// ---------- Reacciones ----------

export const reactToCommentSchema = z.object({ commentId: uuidSchema, type: z.enum(ReactionType) });

// ---------- Estudiantes y notas (traducción de la API REST /student) ----------

const subjectSchema = trimmed(1, 80, 'La asignatura');

export const gradeInputSchema = z.object({
  subject: subjectSchema,
  grade: z.number().int('La nota debe ser un entero').min(0, 'La nota mínima es 0').max(5, 'La nota máxima es 5'),
});

/** No se permiten dos notas de la misma asignatura (sin distinguir mayúsculas) en la misma petición. */
const gradesSchema = z
  .array(gradeInputSchema)
  .max(50, 'Máximo 50 notas')
  .refine(
    (grades) => new Set(grades.map((g) => g.subject.toLowerCase())).size === grades.length,
    'No repitas asignaturas en las notas',
  );

const favoriteSubjectsSchema = z
  .array(subjectSchema)
  .max(20, 'Máximo 20 asignaturas favoritas')
  .transform((subjects) => [...new Set(subjects)]);

const ageSchema = z.number().int('La edad debe ser un entero').min(1, 'La edad debe ser positiva').max(120, 'Edad inválida');

const nicknameSchema = z
  .string()
  .trim()
  .min(2, 'El apodo debe tener al menos 2 caracteres')
  .max(100, 'El apodo debe tener como máximo 100 caracteres');

export const createStudentSchema = z.object({
  name: trimmed(2, 100, 'El nombre'),
  age: ageSchema,
  email: emailSchema,
  isActive: z.boolean().nullish().transform((v) => v ?? true),
  gender: z.enum(Gender),
  favoriteSubjects: favoriteSubjectsSchema.nullish().transform((v) => v ?? []),
  nickname: nicknameSchema.nullish(),
  grades: gradesSchema.nullish().transform((v) => v ?? []),
});

export const updateStudentSchema = z
  .object({
    name: notNull(trimmed(2, 100, 'El nombre')),
    age: notNull(ageSchema),
    email: notNull(emailSchema),
    isActive: notNull(z.boolean()),
    gender: notNull(z.enum(Gender)),
    favoriteSubjects: notNull(favoriteSubjectsSchema),
    nickname: notNull(nicknameSchema),
    grades: notNull(gradesSchema),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), 'Debes enviar al menos un campo para actualizar');

export const studentFilterSchema = z
  .object({
    search: z.string().trim().max(100).nullish(),
    isActive: z.boolean().nullish(),
    gender: z.enum(Gender).nullish(),
  })
  .nullish();

// ---------- Utilidades ----------

export const paginationSchema = z
  .object({
    limit: z.number().int().min(1, 'limit debe ser al menos 1').max(100, 'limit debe ser como máximo 100').nullish(),
    offset: z.number().int().min(0, 'offset no puede ser negativo').nullish(),
  })
  .nullish()
  .transform((p) => ({ limit: p?.limit ?? 20, offset: p?.offset ?? 0 }));

/**
 * Valida `input` con `schema` y devuelve el valor tipado y normalizado.
 * Lanza ValidationError (BAD_USER_INPUT) con el detalle por campo.
 */
export function validate<S extends z.ZodTypeAny>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw ValidationError.fromZod(result.error);
  return result.data;
}

/** Valida un identificador UUID recibido como argumento. */
export function validateId(id: string, field = 'id'): string {
  const result = uuidSchema.safeParse(id);
  if (!result.success) {
    throw new ValidationError('Identificador con formato inválido', { [field]: ['Debe ser un UUID válido'] });
  }
  return result.data;
}
