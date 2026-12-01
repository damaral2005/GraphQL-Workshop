import type { DataSource } from 'typeorm';
import {
  Comment,
  Project,
  ProjectStatus,
  Reaction,
  ReactionType,
  Role,
  Student,
  Task,
  TaskPriority,
  TaskStatus,
  User,
} from './entities';
import { StudentService } from '../services/student.service';
import { hashPassword } from '../auth/password';
import { env } from '../config/env';

/**
 * Garantiza que exista el SUPERADMIN inicial definido en las variables
 * SEED_ADMIN_*. Se ejecuta en cada arranque y es idempotente.
 */
export async function ensureSuperAdmin(ds: DataSource): Promise<User> {
  const users = ds.getRepository(User);
  const email = env.SEED_ADMIN_EMAIL.toLowerCase();
  const existing = await users.findOneBy({ email });
  if (existing) return existing;

  const admin = await users.save(
    users.create({
      name: env.SEED_ADMIN_NAME,
      email,
      passwordHash: await hashPassword(env.SEED_ADMIN_PASSWORD),
      role: Role.SUPERADMIN,
    }),
  );
  console.log(`[seed] SUPERADMIN inicial creado: ${email}`);
  return admin;
}

/** Contraseña de los usuarios de demostración. */
export const DEMO_PASSWORD = 'Demo1234*';

/**
 * Carga datos de demostración (idempotente): los 40 estudiantes de la API
 * REST del curso y dos usuarios regulares con proyectos, tareas asignadas,
 * comentarios y reacciones.
 */
export async function seedDemoData(ds: DataSource): Promise<void> {
  const admin = await ensureSuperAdmin(ds);

  // Estudiantes de la API REST del curso (mismo contenido que su GET /seed).
  if ((await ds.getRepository(Student).count()) === 0) {
    const created = await ds.transaction((manager) => StudentService.loadSeed(manager));
    console.log(`[seed] ${created} estudiantes cargados`);
  }

  const users = ds.getRepository(User);
  if (await users.existsBy({ email: 'ana@workshop.dev' })) {
    console.log('[seed] Los datos de demostración ya existen');
    return;
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const [ana, luis] = await users.save([
    users.create({ name: 'Ana Gómez', email: 'ana@workshop.dev', passwordHash, role: Role.REGULAR }),
    users.create({ name: 'Luis Pérez', email: 'luis@workshop.dev', passwordHash, role: Role.REGULAR }),
  ]);

  const projects = ds.getRepository(Project);
  const [website, mobile] = await projects.save([
    projects.create({
      name: 'Sitio web corporativo',
      description: 'Rediseño del sitio con nuevo branding',
      status: ProjectStatus.ACTIVE,
      ownerId: ana!.id,
    }),
    projects.create({
      name: 'App móvil',
      description: 'Primera versión de la aplicación móvil',
      status: ProjectStatus.PLANNED,
      ownerId: luis!.id,
    }),
  ]);

  const tasks = ds.getRepository(Task);
  const [design, deploy] = await tasks.save([
    tasks.create({
      projectId: website!.id,
      title: 'Diseñar maquetas',
      priority: TaskPriority.HIGH,
      status: TaskStatus.IN_PROGRESS,
      assigneeId: luis!.id,
    }),
    tasks.create({ projectId: website!.id, title: 'Configurar despliegue', assigneeId: ana!.id }),
    tasks.create({ projectId: mobile!.id, title: 'Definir requisitos', priority: TaskPriority.HIGH }),
  ]);

  const comments = ds.getRepository(Comment);
  const [palette, firstVersion] = await comments.save([
    comments.create({ taskId: design!.id, authorId: ana!.id, content: 'Usar la nueva paleta de colores.' }),
    comments.create({ taskId: design!.id, authorId: luis!.id, content: 'Primera versión lista para revisión.' }),
    comments.create({ taskId: deploy!.id, authorId: admin.id, content: 'Recuerden configurar las variables de entorno.' }),
  ]);

  const reactions = ds.getRepository(Reaction);
  await reactions.save([
    reactions.create({ commentId: palette!.id, userId: luis!.id, type: ReactionType.LIKE }),
    reactions.create({ commentId: firstVersion!.id, userId: ana!.id, type: ReactionType.LOVE }),
  ]);

  console.log(`[seed] Datos de demostración creados (usuarios ana@ y luis@workshop.dev, contraseña ${DEMO_PASSWORD})`);
}

/** Permite ejecutar `npm run seed` directamente. */
if (require.main === module) {
  void (async () => {
    const { AppDataSource } = await import('./data-source');
    await AppDataSource.initialize();
    try {
      await seedDemoData(AppDataSource);
    } finally {
      await AppDataSource.destroy();
    }
  })().catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
}
