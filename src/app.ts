import express, { type Express } from 'express';
import cors from 'cors';
import type { DataSource } from 'typeorm';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import depthLimit from 'graphql-depth-limit';
import { typeDefs } from './graphql/typeDefs';
import { resolvers } from './graphql/resolvers';
import { buildContext, type GraphQLContext } from './graphql/context';
import { authMiddleware } from './auth/middleware';
import { formatError } from './errors';
import { env, isProduction } from './config/env';

/** Profundidad máxima de consulta permitida (mitiga consultas abusivas). */
const MAX_QUERY_DEPTH = 8;

export interface CreatedApp {
  app: Express;
  server: ApolloServer<GraphQLContext>;
}

/**
 * Construye la aplicación Express con Apollo Server montado en /graphql.
 * Se separa de index.ts para poder reutilizarla en las pruebas.
 */
export async function createApp(dataSource: DataSource): Promise<CreatedApp> {
  const server = new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers,
    // Introspección y Sandbox habilitados para facilitar la revisión del taller.
    introspection: true,
    plugins: [ApolloServerPluginLandingPageLocalDefault({ embed: true, includeCookies: false })],
    validationRules: [depthLimit(MAX_QUERY_DEPTH)],
    includeStacktraceInErrorResponses: !isProduction,
    formatError: (formatted, error) => formatError(formatted, error, isProduction),
  });
  await server.start();

  const app = express();
  app.disable('x-powered-by');

  app.get('/health', async (_req, res) => {
    try {
      await dataSource.query('SELECT 1');
      res.json({ status: 'ok', database: 'up' });
    } catch {
      res.status(503).json({ status: 'error', database: 'down' });
    }
  });

  const origins = env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((o) => o.trim());

  app.use(
    '/graphql',
    cors({ origin: origins }),
    express.json({ limit: '100kb' }),
    authMiddleware,
    expressMiddleware(server, { context: async ({ req }) => buildContext(req, dataSource) }),
  );

  app.get('/', (_req, res) => res.redirect('/graphql'));

  return { app, server };
}
