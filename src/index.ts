import 'reflect-metadata';
import { env } from './config/env';
import { AppDataSource } from './database/data-source';
import { ensureSuperAdmin, seedDemoData } from './database/seed';
import { createApp } from './app';

/** Punto de entrada: conecta la BD, asegura el SUPERADMIN y levanta HTTP. */
async function main(): Promise<void> {
  await AppDataSource.initialize();
  await ensureSuperAdmin(AppDataSource);
  if (env.SEED_DEMO_DATA) await seedDemoData(AppDataSource);

  const { app, server } = await createApp(AppDataSource);
  const http = app.listen(env.PORT, () => {
    console.log(`🚀 GraphQL listo en http://localhost:${env.PORT}/graphql`);
  });

  // Cierre ordenado (Railway/Render envían SIGTERM al redesplegar).
  const shutdown = async (signal: string) => {
    console.log(`Recibido ${signal}, cerrando...`);
    http.close();
    await server.stop();
    await AppDataSource.destroy();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((err: unknown) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});
