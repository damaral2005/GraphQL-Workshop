import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, chai, describe, expect, it } from 'vitest';
import { seedDemoData } from '../src/database/seed';
import { ADMIN, setup, type TestContext } from './helpers';

/**
 * Ejecuta la colección de Postman en orden contra la app (como el Collection
 * Runner), evaluando los scripts de prueba de cada request con un `pm` mínimo.
 * Garantiza que el archivo entregado para revisión funciona de punta a punta.
 */
interface PostmanItem {
  name: string;
  item?: PostmanItem[];
  event?: { listen: string; script: { exec: string[] } }[];
  request?: {
    header: { key: string; value: string }[];
    body: { graphql: { query: string; variables: string } };
  };
}

const collection = JSON.parse(
  readFileSync(join(__dirname, '..', 'postman', 'GraphQL-Workshop.postman_collection.json'), 'utf8'),
) as { item: PostmanItem[]; variable: { key: string; value: string }[] };

const flatten = (items: PostmanItem[]): PostmanItem[] => items.flatMap((i) => (i.item ? flatten(i.item) : [i]));

let t: TestContext;

beforeAll(async () => {
  t = await setup();
  await seedDemoData(t.ds);
});

afterAll(async () => {
  await t?.close();
});

describe('Colección de Postman', () => {
  it('todas las requests pasan sus pruebas al ejecutarse en orden', async () => {
    const vars = new Map(collection.variable.map((v) => [v.key, v.value]));
    vars.set('adminEmail', ADMIN.email);
    vars.set('adminPassword', ADMIN.password);
    let counter = 0;
    const substitute = (s: string) =>
      s.replace(/\{\{(\$?\w+)\}\}/g, (_m, k: string) => (k === '$timestamp' ? `${Date.now()}${counter++}` : (vars.get(k) ?? '')));

    const failures: string[] = [];
    const items = flatten(collection.item);
    expect(items.length).toBeGreaterThan(30);

    for (const item of items) {
      const { query, variables } = item.request!.body.graphql;
      const req = request(t.app).post('/graphql');
      for (const h of item.request!.header) req.set(h.key, substitute(h.value));
      const res = await req.send({ query, variables: JSON.parse(substitute(variables)) });

      const pm = {
        response: { json: () => res.body },
        expect: chai.expect,
        test: (name: string, fn: () => void) => {
          try {
            fn();
          } catch (err) {
            failures.push(`${item.name} › ${name}: ${(err as Error).message}`);
          }
        },
        collectionVariables: { set: (k: string, v: string) => vars.set(k, v) },
      };
      const script = item.event?.find((e) => e.listen === 'test')?.script.exec.join('\n') ?? '';
      new Function('pm', script)(pm);
    }

    expect(failures).toEqual([]);
  });
});
