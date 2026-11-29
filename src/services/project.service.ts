import { ILike, type FindOptionsWhere, type Repository } from 'typeorm';
import { Project, User } from '../database/entities';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors';
import {
  createProjectSchema,
  paginationSchema,
  projectFilterSchema,
  updateProjectSchema,
  validate,
  validateId,
} from '../validation/schemas';
import { isSuperAdmin, requireAuth } from '../auth/guards';
import type { GraphQLContext } from '../graphql/context';

/**
 * Gestión de proyectos (módulo 1).
 * - Un usuario autenticado crea, ve, modifica y elimina sus propios proyectos.
 * - Un SUPERADMIN gestiona los proyectos de cualquier usuario.
 */
export class ProjectService {
  private readonly projects: Repository<Project>;

  constructor(private readonly ctx: GraphQLContext) {
    this.projects = ctx.dataSource.getRepository(Project);
  }

  /** Indica si el usuario autenticado puede gestionar el proyecto. */
  canManage(project: Project): boolean {
    const user = requireAuth(this.ctx);
    return isSuperAdmin(user) || project.ownerId === user.id;
  }

  async list(filter: unknown, pagination: unknown): Promise<Project[]> {
    const user = requireAuth(this.ctx);
    const f = validate(projectFilterSchema, filter);
    const page = validate(paginationSchema, pagination);

    if (f?.ownerId && !isSuperAdmin(user) && f.ownerId !== user.id) {
      throw new ForbiddenError('Solo un SUPERADMIN puede ver proyectos de otros usuarios');
    }

    const where: FindOptionsWhere<Project> = {};
    // Un usuario regular solo ve sus proyectos; el SUPERADMIN ve todos (o filtra por dueño).
    if (!isSuperAdmin(user)) where.ownerId = user.id;
    else if (f?.ownerId) where.ownerId = f.ownerId;
    if (f?.status) where.status = f.status;
    if (f?.search) where.name = ILike(`%${f.search}%`);

    return this.projects.find({ where, order: { createdAt: 'DESC' }, take: page.limit, skip: page.offset });
  }

  /** Obtiene un proyecto verificando que el usuario pueda gestionarlo. */
  async getById(id: string): Promise<Project> {
    const project = await this.findOrFail(id);
    this.assertCanManage(project);
    return project;
  }

  async create(input: unknown): Promise<Project> {
    const user = requireAuth(this.ctx);
    const data = validate(createProjectSchema, input);

    let ownerId = user.id;
    if (data.ownerId && data.ownerId !== user.id) {
      if (!isSuperAdmin(user)) throw new ForbiddenError('Solo un SUPERADMIN puede crear proyectos para otros usuarios');
      await this.assertUserExists(data.ownerId, 'ownerId');
      ownerId = data.ownerId;
    }

    return this.projects.save(
      this.projects.create({ name: data.name, description: data.description ?? null, status: data.status, ownerId }),
    );
  }

  async update(id: string, input: unknown): Promise<Project> {
    const user = requireAuth(this.ctx);
    const data = validate(updateProjectSchema, input);
    const project = await this.getById(id);

    if (data.ownerId && data.ownerId !== project.ownerId) {
      if (!isSuperAdmin(user)) throw new ForbiddenError('Solo un SUPERADMIN puede transferir proyectos');
      await this.assertUserExists(data.ownerId, 'ownerId');
      project.ownerId = data.ownerId;
      // Evita que TypeORM sobrescriba owner_id con la relación cargada anteriormente.
      delete project.owner;
    }
    if (data.name) project.name = data.name;
    if (data.description !== undefined) project.description = data.description;
    if (data.status) project.status = data.status;

    const saved = await this.projects.save(project);
    this.ctx.loaders.projectById.clear(saved.id);
    return saved;
  }

  async delete(id: string): Promise<{ id: string; success: boolean; message: string }> {
    const project = await this.getById(id);
    await this.projects.delete({ id: project.id });
    this.ctx.loaders.projectById.clear(project.id);
    return { id: project.id, success: true, message: `Proyecto "${project.name}" eliminado junto con sus tareas` };
  }

  assertCanManage(project: Project): void {
    if (!this.canManage(project)) throw new ForbiddenError('No tienes permisos sobre este proyecto');
  }

  async findOrFail(id: string): Promise<Project> {
    requireAuth(this.ctx);
    const project = await this.ctx.loaders.projectById.load(validateId(id));
    if (!project) throw new NotFoundError('Proyecto', id);
    return project;
  }

  private async assertUserExists(id: string, field: string): Promise<void> {
    const exists = await this.ctx.dataSource.getRepository(User).existsBy({ id });
    if (!exists) throw new ValidationError('El usuario indicado no existe', { [field]: ['Usuario no encontrado'] });
  }
}
