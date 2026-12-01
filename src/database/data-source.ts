import 'reflect-metadata';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { env } from '../config/env';
import { Comment, Grade, Project, Reaction, Student, Task, User } from './entities';

/**
 * Construye las opciones de conexión. Si existe DATABASE_URL (proveedores en
 * la nube como Railway/Render/Neon) se usa; si no, las variables DB_*.
 */
export function buildDataSourceOptions(overrides: Partial<DataSourceOptions> = {}): DataSourceOptions {
  const connection = env.DATABASE_URL
    ? { url: env.DATABASE_URL }
    : {
        host: env.DB_HOST,
        port: env.DB_PORT,
        database: env.DB_NAME,
        username: env.DB_USER,
        password: env.DB_PASSWORD,
      };

  return {
    type: 'postgres',
    ...connection,
    ssl: env.DB_SSL ? { rejectUnauthorized: false } : false,
    entities: [User, Project, Task, Comment, Reaction, Student, Grade],
    // El esquema se sincroniza a partir de las entidades (ver README: limitaciones).
    synchronize: true,
    logging: false,
    ...overrides,
  } as DataSourceOptions;
}

export const AppDataSource = new DataSource(buildDataSourceOptions());
