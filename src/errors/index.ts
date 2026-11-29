import { GraphQLError, type GraphQLFormattedError } from 'graphql';
import { unwrapResolverError } from '@apollo/server/errors';
import { ZodError } from 'zod';
import { QueryFailedError } from 'typeorm';

/**
 * Códigos de error que la API devuelve en `extensions.code`. Los clientes
 * pueden reaccionar a ellos sin depender del texto del mensaje.
 */
export enum ErrorCode {
  UNAUTHENTICATED = 'UNAUTHENTICATED',
  FORBIDDEN = 'FORBIDDEN',
  BAD_USER_INPUT = 'BAD_USER_INPUT',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
}

/** Estado HTTP sugerido para cada código (útil para clientes y logs). */
const HTTP_STATUS: Record<ErrorCode, number> = {
  [ErrorCode.UNAUTHENTICATED]: 401,
  [ErrorCode.FORBIDDEN]: 403,
  [ErrorCode.BAD_USER_INPUT]: 400,
  [ErrorCode.NOT_FOUND]: 404,
  [ErrorCode.CONFLICT]: 409,
  [ErrorCode.INTERNAL_SERVER_ERROR]: 500,
};

/** Error de dominio base: un GraphQLError con código y datos adicionales. */
export class AppError extends GraphQLError {
  constructor(message: string, code: ErrorCode, extra: Record<string, unknown> = {}) {
    super(message, { extensions: { code, httpStatus: HTTP_STATUS[code], ...extra } });
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Debes iniciar sesión para realizar esta operación') {
    super(message, ErrorCode.UNAUTHENTICATED);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'No tienes permisos para realizar esta operación') {
    super(message, ErrorCode.FORBIDDEN);
  }
}

export class NotFoundError extends AppError {
  constructor(entity: string, id?: string) {
    super(id ? `${entity} con id "${id}" no encontrado` : `${entity} no encontrado`, ErrorCode.NOT_FOUND, {
      entity,
    });
  }
}

export class ConflictError extends AppError {
  constructor(message: string, field?: string) {
    super(message, ErrorCode.CONFLICT, field ? { field } : {});
  }
}

/** Errores de validación de entrada, con el detalle por campo. */
export class ValidationError extends AppError {
  constructor(message: string, fieldErrors: Record<string, string[]>) {
    super(message, ErrorCode.BAD_USER_INPUT, { fieldErrors });
  }

  static fromZod(error: ZodError): ValidationError {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.length ? issue.path.join('.') : '_';
      (fieldErrors[key] ??= []).push(issue.message);
    }
    return new ValidationError('Los datos enviados no son válidos', fieldErrors);
  }
}

/** Código de PostgreSQL para violación de restricción UNIQUE. */
const PG_UNIQUE_VIOLATION = '23505';
/** Código de PostgreSQL para texto con formato inválido (p. ej. UUID mal formado). */
const PG_INVALID_TEXT = '22P02';

/**
 * Traduce errores no controlados a errores de dominio y oculta detalles
 * internos (SQL, stack traces) en producción. Se usa como `formatError` de Apollo.
 */
export function formatError(formatted: GraphQLFormattedError, error: unknown, hideInternals: boolean): GraphQLFormattedError {
  const original = unwrapResolverError(error);

  if (original instanceof AppError) {
    return withoutStack(formatted, hideInternals);
  }

  if (original instanceof ZodError) {
    const validation = ValidationError.fromZod(original);
    return { ...formatted, message: validation.message, extensions: validation.extensions };
  }

  if (original instanceof QueryFailedError) {
    const code = (original.driverError as { code?: string } | undefined)?.code;
    if (code === PG_UNIQUE_VIOLATION) {
      const conflict = new ConflictError('El recurso ya existe (valor duplicado)');
      return { ...formatted, message: conflict.message, extensions: conflict.extensions };
    }
    if (code === PG_INVALID_TEXT) {
      const bad = new ValidationError('Identificador con formato inválido', { id: ['Debe ser un UUID válido'] });
      return { ...formatted, message: bad.message, extensions: bad.extensions };
    }
  }

  // Errores de validación/sintaxis de GraphQL u otros ya clasificados por Apollo.
  const code = formatted.extensions?.code;
  if (code && code !== ErrorCode.INTERNAL_SERVER_ERROR) {
    return withoutStack(formatted, hideInternals);
  }

  // Error inesperado: se registra en el servidor y se oculta su detalle al cliente.
  console.error('[graphql] Error no controlado:', original);
  return {
    message: hideInternals ? 'Error interno del servidor' : formatted.message,
    locations: formatted.locations,
    path: formatted.path,
    extensions: { code: ErrorCode.INTERNAL_SERVER_ERROR, httpStatus: 500 },
  };
}

function withoutStack(formatted: GraphQLFormattedError, hideInternals: boolean): GraphQLFormattedError {
  if (!hideInternals || !formatted.extensions) return formatted;
  const { stacktrace: _stacktrace, ...extensions } = formatted.extensions;
  return { ...formatted, extensions };
}
