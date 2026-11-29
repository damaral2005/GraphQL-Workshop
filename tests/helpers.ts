import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, print, separateOperations } from 'graphql';
import request from 'supertest';
import { DataSource } from 'typeorm';
import type { Express } from 'express';
import { buildDataSourceOptions } from '../src/database/data-source';
import { ensureSuperAdmin } from '../src/database/seed';
import { createApp, type CreatedApp } from '../src/app';

/** Operaciones con nombre extraídas de operations/operations.graphql (con sus fragments). */
const operations = separateOperations(
  parse(readFileSync(join(__dirname, '..', 'operations', 'operations.graphql'), 'utf8')),
);

export type OperationName = keyof typeof operations & string;

export interface GqlResponse<T = Record<string, any>> {
  status: number;
  data: T | null;
  errors?: { message: string; extensions: { code: string; [k: string]: unknown } }[];
}

export interface TestContext {
  ds: DataSource;
  app: Express;
  created: CreatedApp;
  /** Ejecuta una operación del archivo de operaciones. */
  op: <T = Record<string, any>>(name: string, variables?: object, token?: string) => Promise<GqlResponse<T>>;
  /** Ejecuta un documento GraphQL arbitrario. */
  raw: <T = Record<string, any>>(query: string, variables?: object, token?: string) => Promise<GqlResponse<T>>;
  login: (email: string, password: string) => Promise<string>;
  close: () => Promise<void>;
}

export const ADMIN = { email: 'admin@test.dev', password: 'Admin123*' };

/** Levanta la app sobre una base de datos limpia. */
export async function setup(): Promise<TestContext> {
  const ds = new DataSource(buildDataSourceOptions({ dropSchema: true, synchronize: true }));
  await ds.initialize();
  await ensureSuperAdmin(ds);
  const created = await createApp(ds);
  const app = created.app;

  const raw: TestContext['raw'] = async (query, variables, token) => {
    const req = request(app).post('/graphql').set('Content-Type', 'application/json');
    if (token) req.set('Authorization', `Bearer ${token}`);
    const res = await req.send({ query, variables });
    return { status: res.status, data: res.body.data ?? null, errors: res.body.errors };
  };

  const op: TestContext['op'] = (name, variables, token) => {
    const doc = operations[name];
    if (!doc) throw new Error(`Operación desconocida: ${name}`);
    return raw(print(doc), variables, token);
  };

  const login = async (email: string, password: string) => {
    const res = await op<{ login: { token: string } }>('Login', { input: { email, password } });
    if (!res.data) throw new Error(`Login falló: ${JSON.stringify(res.errors)}`);
    return res.data.login.token;
  };

  return {
    ds,
    app,
    created,
    op,
    raw,
    login,
    close: async () => {
      await created.server.stop();
      await ds.destroy();
    },
  };
}

/** Devuelve el código del primer error de la respuesta. */
export const errorCode = (res: GqlResponse): string | undefined => res.errors?.[0]?.extensions.code;
