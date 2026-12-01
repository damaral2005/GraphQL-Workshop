import DataLoader from 'dataloader';
import { In, type DataSource } from 'typeorm';
import { Comment, Grade, Project, Reaction, Task, User } from '../database/entities';

/**
 * DataLoaders por petición. Agrupan las consultas de los resolvers de campo
 * (p. ej. `task.assignee` para 50 tareas) en una sola consulta `WHERE id IN
 * (...)`, evitando el problema N+1 típico de GraphQL. Se crean por petición
 * para que la caché nunca se comparta entre usuarios.
 */
export interface Loaders {
  userById: DataLoader<string, User | null>;
  projectById: DataLoader<string, Project | null>;
  taskById: DataLoader<string, Task | null>;
  tasksByProjectId: DataLoader<string, Task[]>;
  taskCountByProjectId: DataLoader<string, number>;
  commentsByTaskId: DataLoader<string, Comment[]>;
  reactionsByCommentId: DataLoader<string, Reaction[]>;
  gradesByStudentId: DataLoader<string, Grade[]>;
}

/** Ordena los resultados según las claves pedidas (requisito de DataLoader). */
function byId<T extends { id: string }>(keys: readonly string[], rows: T[]): (T | null)[] {
  const map = new Map(rows.map((r) => [r.id, r]));
  return keys.map((k) => map.get(k) ?? null);
}

function groupBy<T>(keys: readonly string[], rows: T[], key: (row: T) => string): T[][] {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const k = key(row);
    const list = map.get(k);
    if (list) list.push(row);
    else map.set(k, [row]);
  }
  return keys.map((k) => map.get(k) ?? []);
}

export function createLoaders(ds: DataSource): Loaders {
  const users = ds.getRepository(User);
  const projects = ds.getRepository(Project);
  const tasks = ds.getRepository(Task);
  const comments = ds.getRepository(Comment);
  const reactions = ds.getRepository(Reaction);
  const grades = ds.getRepository(Grade);

  return {
    userById: new DataLoader(async (ids) => byId(ids, await users.findBy({ id: In([...ids]) }))),
    projectById: new DataLoader(async (ids) => byId(ids, await projects.findBy({ id: In([...ids]) }))),
    taskById: new DataLoader(async (ids) => byId(ids, await tasks.findBy({ id: In([...ids]) }))),
    tasksByProjectId: new DataLoader(async (ids) => {
      const rows = await tasks.find({ where: { projectId: In([...ids]) }, order: { createdAt: 'ASC' } });
      return groupBy(ids, rows, (t) => t.projectId);
    }),
    taskCountByProjectId: new DataLoader(async (ids) => {
      const rows = await tasks
        .createQueryBuilder('t')
        .select('t.project_id', 'projectId')
        .addSelect('COUNT(*)::int', 'count')
        .where('t.project_id IN (:...ids)', { ids: [...ids] })
        .groupBy('t.project_id')
        .getRawMany<{ projectId: string; count: number }>();
      const map = new Map(rows.map((r) => [r.projectId, Number(r.count)]));
      return ids.map((id) => map.get(id) ?? 0);
    }),
    commentsByTaskId: new DataLoader(async (ids) => {
      const rows = await comments.find({ where: { taskId: In([...ids]) }, order: { createdAt: 'ASC' } });
      return groupBy(ids, rows, (c) => c.taskId);
    }),
    reactionsByCommentId: new DataLoader(async (ids) => {
      const rows = await reactions.find({ where: { commentId: In([...ids]) }, order: { createdAt: 'ASC' } });
      return groupBy(ids, rows, (r) => r.commentId);
    }),
    gradesByStudentId: new DataLoader(async (ids) => {
      const rows = await grades.find({ where: { studentId: In([...ids]) }, order: { subject: 'ASC' } });
      return groupBy(ids, rows, (g) => g.studentId);
    }),
  };
}
