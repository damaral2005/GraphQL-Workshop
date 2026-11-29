import { defineConfig } from 'vitest/config';

/**
 * Las pruebas de integración usan una base PostgreSQL desechable
 * (servicio `postgres-test` de compose.yaml: `npm run db:test:up`).
 */
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
      DB_HOST: '127.0.0.1',
      DB_PORT: '5436',
      DB_NAME: 'workshop_test',
      DB_USER: 'workshop_test',
      DB_PASSWORD: 'workshop_test_local',
      DB_SSL: 'false',
      JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      JWT_EXPIRES_IN: '1h',
      SEED_ADMIN_EMAIL: 'admin@test.dev',
      SEED_ADMIN_PASSWORD: 'Admin123*',
    },
  },
});
