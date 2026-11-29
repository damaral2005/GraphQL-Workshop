import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { Role } from '../database/entities';

/** Datos incluidos en el JWT. Se mantienen mínimos a propósito. */
export interface JwtPayload {
  /** Id del usuario (claim estándar `sub`). */
  sub: string;
  role: Role;
}

const ISSUER = 'graphql-workshop';
const AUDIENCE = 'graphql-workshop-clients';

/** Firma un token HS256 para el usuario. */
export function signToken(payload: JwtPayload): string {
  return jwt.sign({ role: payload.role }, env.JWT_SECRET, {
    subject: payload.sub,
    algorithm: 'HS256',
    issuer: ISSUER,
    audience: AUDIENCE,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

/** Resultado de verificar un token: payload válido o motivo del rechazo. */
export type VerifyResult = { ok: true; payload: JwtPayload } | { ok: false; reason: string };

/**
 * Verifica firma, algoritmo (fijado para evitar ataques `alg: none`),
 * emisor, audiencia y expiración.
 */
export function verifyToken(token: string): VerifyResult {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
    if (typeof decoded === 'string' || !decoded.sub || !Object.values(Role).includes(decoded.role)) {
      return { ok: false, reason: 'Token con formato inválido' };
    }
    return { ok: true, payload: { sub: decoded.sub, role: decoded.role as Role } };
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) return { ok: false, reason: 'El token ha expirado' };
    return { ok: false, reason: 'Token inválido' };
  }
}
