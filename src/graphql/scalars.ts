import { GraphQLScalarType, Kind } from 'graphql';

function parseDate(value: unknown): Date {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new TypeError('DateTime debe ser una cadena ISO-8601');
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new TypeError(`DateTime inválido: "${String(value)}"`);
  return date;
}

/** Escalar DateTime: se serializa como ISO-8601 y se recibe como Date. */
export const DateTimeScalar = new GraphQLScalarType<Date, string>({
  name: 'DateTime',
  description: 'Fecha y hora en formato ISO-8601',
  serialize(value) {
    const date = value instanceof Date ? value : parseDate(value);
    return date.toISOString();
  },
  parseValue: parseDate,
  parseLiteral(ast) {
    if (ast.kind !== Kind.STRING) throw new TypeError('DateTime debe ser una cadena ISO-8601');
    return parseDate(ast.value);
  },
});
