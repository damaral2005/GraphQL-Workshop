import { ILike, type FindOptionsWhere, type Repository } from 'typeorm';
import { Role, User } from '../database/entities';
import { ConflictError, ForbiddenError, NotFoundError } from '../errors';
import {
  createUserSchema,
  paginationSchema,
  updateUserSchema,
  userFilterSchema,
  validate,
  validateId,
} from '../validation/schemas';
import { hashPassword } from '../auth/password';
import { isSuperAdmin, requireAuth, requireRole } from '../auth/guards';
import type { GraphQLContext } from '../graphql/context';

/**
 * Gestión de usuarios.
 * - Cualquier usuario autenticado puede consultar la lista de usuarios.
 * - Solo SUPERADMIN puede crear, modificar o eliminar usuarios.
 */
export class UserService {
  private readonly users: Repository<User>;

  constructor(private readonly ctx: GraphQLContext) {
    this.users = ctx.dataSource.getRepository(User);
  }

  me(): User {
    return requireAuth(this.ctx);
  }

  async list(filter: unknown, pagination: unknown): Promise<User[]> {
    requireAuth(this.ctx);
    const f = validate(userFilterSchema, filter);
    const page = validate(paginationSchema, pagination);

    const base: FindOptionsWhere<User> = f?.role ? { role: f.role } : {};
    const where = f?.search
      ? [
          { ...base, name: ILike(`%${f.search}%`) },
          { ...base, email: ILike(`%${f.search}%`) },
        ]
      : base;

    return this.users.find({ where, order: { createdAt: 'ASC' }, take: page.limit, skip: page.offset });
  }

  async getById(id: string): Promise<User> {
    requireAuth(this.ctx);
    const user = await this.ctx.loaders.userById.load(validateId(id));
    if (!user) throw new NotFoundError('Usuario', id);
    return user;
  }

  async create(input: unknown): Promise<User> {
    requireRole(this.ctx, Role.SUPERADMIN);
    const data = validate(createUserSchema, input);
    await this.assertEmailAvailable(data.email);
    return this.users.save(
      this.users.create({
        name: data.name,
        email: data.email,
        role: data.role,
        passwordHash: await hashPassword(data.password),
      }),
    );
  }

  async update(id: string, input: unknown): Promise<User> {
    const actor = requireRole(this.ctx, Role.SUPERADMIN);
    const data = validate(updateUserSchema, input);
    const user = await this.findOrFail(id);

    if (data.email && data.email !== user.email) {
      await this.assertEmailAvailable(data.email);
      user.email = data.email;
    }
    if (data.name) user.name = data.name;
    if (data.password) user.passwordHash = await hashPassword(data.password);
    if (data.role && data.role !== user.role) {
      if (user.role === Role.SUPERADMIN) await this.assertNotLastSuperAdmin('degradar');
      if (user.id === actor.id) throw new ForbiddenError('No puedes cambiar tu propio rol');
      user.role = data.role;
    }

    const saved = await this.users.save(user);
    this.ctx.loaders.userById.clear(saved.id);
    return saved;
  }

  async delete(id: string): Promise<{ id: string; success: boolean; message: string }> {
    const actor = requireRole(this.ctx, Role.SUPERADMIN);
    const user = await this.findOrFail(id);
    if (user.id === actor.id) throw new ForbiddenError('No puedes eliminar tu propia cuenta');
    if (user.role === Role.SUPERADMIN) await this.assertNotLastSuperAdmin('eliminar');

    await this.users.delete({ id: user.id });
    this.ctx.loaders.userById.clear(user.id);
    return { id: user.id, success: true, message: `Usuario ${user.email} eliminado` };
  }

  /** Los proyectos y tareas asignadas de un usuario solo los ve él mismo o un SUPERADMIN. */
  assertCanViewPrivateData(target: User): void {
    const viewer = requireAuth(this.ctx);
    if (viewer.id !== target.id && !isSuperAdmin(viewer)) {
      throw new ForbiddenError('Solo puedes ver tus propios proyectos y tareas asignadas');
    }
  }

  private async findOrFail(id: string): Promise<User> {
    const user = await this.users.findOneBy({ id: validateId(id) });
    if (!user) throw new NotFoundError('Usuario', id);
    return user;
  }

  private async assertEmailAvailable(email: string): Promise<void> {
    if (await this.users.existsBy({ email })) {
      throw new ConflictError('Ya existe un usuario con ese correo', 'email');
    }
  }

  /** Garantiza que siempre quede al menos un SUPERADMIN en el sistema. */
  private async assertNotLastSuperAdmin(action: string): Promise<void> {
    const count = await this.users.countBy({ role: Role.SUPERADMIN });
    if (count <= 1) throw new ForbiddenError(`No se puede ${action} al último SUPERADMIN`);
  }
}
