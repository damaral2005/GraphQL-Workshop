import type { DataSource } from 'typeorm';
import type { Request } from 'express';
import { User } from '../database/entities';
import { createLoaders, type Loaders } from './loaders';
import { createServices, type Services } from '../services';

/** Contexto disponible en todos los resolvers. */
export interface GraphQLContext {
  dataSource: DataSource;
  /** Usuario autenticado (cargado desde la BD) o null si no hay sesión válida. */
  currentUser: User | null;
  /** Motivo por el cual el token fue rechazado, si se envió uno. */
  authError: string | null;
  loaders: Loaders;
  services: Services;
}

/**
 * Construye el contexto de cada petición a partir del resultado del
 * middleware de autenticación (`req.auth`).
 */
export async function buildContext(req: Request, dataSource: DataSource): Promise<GraphQLContext> {
  let currentUser: User | null = null;
  let authError: string | null = req.auth?.error ?? null;

  const payload = req.auth?.payload;
  if (payload) {
    currentUser = await dataSource.getRepository(User).findOneBy({ id: payload.sub });
    if (!currentUser) authError = 'El usuario del token ya no existe';
  }

  const ctx = { dataSource, currentUser, authError, loaders: createLoaders(dataSource) } as GraphQLContext;
  ctx.services = createServices(ctx);
  return ctx;
}
