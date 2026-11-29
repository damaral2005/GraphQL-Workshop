import type { Repository } from 'typeorm';
import { Task, TaskStatus, User } from '../database/entities';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors';
import { createTaskSchema, updateTaskSchema, validate, validateId } from '../validation/schemas';
import { isSuperAdmin, requireAuth } from '../auth/guards';
import type { GraphQLContext } from '../graphql/context';
import type { ProjectService } from './project.service';

/**
 * Gestión de tareas (módulo 2, vinculado a proyectos).
 * - Quien gestiona el proyecto (dueño o SUPERADMIN) tiene CRUD completo.
 * - El usuario asignado puede ver la tarea y cambiar únicamente su estado.
 */
export class TaskService {
  private readonly tasks: Repository<Task>;

  constructor(
    private readonly ctx: GraphQLContext,
    private readonly projects: ProjectService,
  ) {
    this.tasks = ctx.dataSource.getRepository(Task);
  }

  async listByProject(projectId: string, status?: TaskStatus | null): Promise<Task[]> {
    const project = await this.projects.getById(projectId);
    const tasks = await this.ctx.loaders.tasksByProjectId.load(project.id);
    return status ? tasks.filter((t) => t.status === status) : tasks;
  }

  /** Tareas asignadas al usuario autenticado. */
  async myTasks(status?: TaskStatus | null): Promise<Task[]> {
    const user = requireAuth(this.ctx);
    return this.assignedTo(user.id, status);
  }

  async assignedTo(userId: string, status?: TaskStatus | null): Promise<Task[]> {
    return this.tasks.find({
      where: { assigneeId: userId, ...(status ? { status } : {}) },
      order: { createdAt: 'ASC' },
    });
  }

  async getById(id: string): Promise<Task> {
    const task = await this.findOrFail(id);
    await this.assertCanView(task);
    return task;
  }

  async create(input: unknown): Promise<Task> {
    const data = validate(createTaskSchema, input);
    const project = await this.projects.getById(data.projectId);
    if (data.assigneeId) await this.assertUserExists(data.assigneeId);

    const task = await this.tasks.save(
      this.tasks.create({
        projectId: project.id,
        title: data.title,
        description: data.description ?? null,
        status: data.status,
        priority: data.priority,
        dueDate: data.dueDate ?? null,
        assigneeId: data.assigneeId ?? null,
      }),
    );
    this.ctx.loaders.tasksByProjectId.clear(project.id);
    this.ctx.loaders.taskCountByProjectId.clear(project.id);
    return task;
  }

  async update(id: string, input: unknown): Promise<Task> {
    const user = requireAuth(this.ctx);
    const data = validate(updateTaskSchema, input);
    const task = await this.findOrFail(id);

    if (!(await this.canManage(task))) {
      // El asignado solo puede cambiar el estado de su tarea.
      const onlyStatus = Object.entries(data).every(([k, v]) => k === 'status' || v === undefined);
      if (task.assigneeId !== user.id || !onlyStatus) {
        throw new ForbiddenError(
          task.assigneeId === user.id
            ? 'Como usuario asignado solo puedes cambiar el estado de la tarea'
            : 'No tienes permisos sobre esta tarea',
        );
      }
    }

    if (data.assigneeId) await this.assertUserExists(data.assigneeId);
    if (data.title) task.title = data.title;
    if (data.description !== undefined) task.description = data.description;
    if (data.status) task.status = data.status;
    if (data.priority) task.priority = data.priority;
    if (data.dueDate !== undefined) task.dueDate = data.dueDate;
    if (data.assigneeId !== undefined) {
      task.assigneeId = data.assigneeId;
      delete task.assignee;
    }

    const saved = await this.tasks.save(task);
    this.ctx.loaders.taskById.clear(saved.id);
    this.ctx.loaders.tasksByProjectId.clear(saved.projectId);
    return saved;
  }

  async delete(id: string): Promise<{ id: string; success: boolean; message: string }> {
    const task = await this.findOrFail(id);
    if (!(await this.canManage(task))) throw new ForbiddenError('No tienes permisos sobre esta tarea');
    await this.tasks.delete({ id: task.id });
    this.ctx.loaders.taskById.clear(task.id);
    this.ctx.loaders.tasksByProjectId.clear(task.projectId);
    this.ctx.loaders.taskCountByProjectId.clear(task.projectId);
    return { id: task.id, success: true, message: `Tarea "${task.title}" eliminada` };
  }

  /** Dueño del proyecto o SUPERADMIN. */
  async canManage(task: Task): Promise<boolean> {
    const user = requireAuth(this.ctx);
    if (isSuperAdmin(user)) return true;
    const project = await this.ctx.loaders.projectById.load(task.projectId);
    return project?.ownerId === user.id;
  }

  /** Puede ver: quien gestiona el proyecto o el usuario asignado. */
  async canView(task: Task): Promise<boolean> {
    const user = requireAuth(this.ctx);
    return task.assigneeId === user.id || (await this.canManage(task));
  }

  async assertCanView(task: Task): Promise<void> {
    if (!(await this.canView(task))) throw new ForbiddenError('No tienes acceso a esta tarea');
  }

  async findOrFail(id: string): Promise<Task> {
    requireAuth(this.ctx);
    const task = await this.ctx.loaders.taskById.load(validateId(id));
    if (!task) throw new NotFoundError('Tarea', id);
    return task;
  }

  private async assertUserExists(id: string): Promise<void> {
    const exists = await this.ctx.dataSource.getRepository(User).existsBy({ id });
    if (!exists) throw new ValidationError('El usuario asignado no existe', { assigneeId: ['Usuario no encontrado'] });
  }
}
