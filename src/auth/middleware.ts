import type { NextFunction, Request, Response } from 'express';
import { verifyToken, type JwtPayload } from './jwt';

/** Información de autenticación que el middleware adjunta a cada petición. */
export interface RequestAuth {
  /** Payload del JWT si el token es válido. */
  payload?: JwtPayload;
  /** Motivo del rechazo si se envió un token inválido o expirado. */
  error?: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: RequestAuth;
  }
}

/**
 * Middleware de autenticación de Express. Lee `Authorization: Bearer <jwt>`,
 * lo verifica y deja el resultado en `req.auth`. No rechaza la petición por sí
 * mismo: operaciones públicas como `login` o `register` deben seguir
 * funcionando; la autorización se aplica después en cada resolver
 * (ver src/auth/guards.ts).
 */
export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header) {
    req.auth = {};
    return next();
  }

  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    req.auth = { error: 'Encabezado Authorization inválido. Usa: Bearer <token>' };
    return next();
  }

  const result = verifyToken(token);
  req.auth = result.ok ? { payload: result.payload } : { error: result.reason };
  next();
}
