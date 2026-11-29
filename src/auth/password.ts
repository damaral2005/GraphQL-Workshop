import bcrypt from 'bcryptjs';

/** Coste de bcrypt. 10 es un equilibrio razonable entre seguridad y latencia. */
const SALT_ROUNDS = 10;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/**
 * Hash ficticio para comparar cuando el correo no existe, de modo que el
 * tiempo de respuesta no revele qué correos están registrados.
 */
export const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', SALT_ROUNDS);
