import { AuthenticationError, ForbiddenError } from '../errors';
import { Role, type User } from '../database/entities';
import type { GraphQLContext } from '../graphql/context';

/**
 * Exige un usuario autenticado. Devuelve el usuario cargado desde la base de
 * datos (no solo el token), de modo que un usuario eliminado o con rol
 * cambiado pierde de inmediato sus permisos.
 */
export function requireAuth(ctx: GraphQLContext): User {
  if (ctx.currentUser) return ctx.currentUser;
  throw new AuthenticationError(ctx.authError ?? undefined);
}

/** Exige que el usuario autenticado tenga alguno de los roles indicados. */
export function requireRole(ctx: GraphQLContext, ...roles: Role[]): User {
  const user = requireAuth(ctx);
  if (!roles.includes(user.role)) {
    throw new ForbiddenError(`Esta operación requiere el rol: ${roles.join(' o ')}`);
  }
  return user;
}

export const isSuperAdmin = (user: User): boolean => user.role === Role.SUPERADMIN;
