import { buildApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './shared/database/prisma.js';

async function start(): Promise<void> {
  const app = await buildApp();

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info(`Recibida señal ${signal}. Cerrando servidor de forma segura...`);
    try {
      await app.close();
      await prisma.$disconnect();
      process.exit(0);
    } catch (error) {
      app.log.error(error, 'Error durante el apagado del servidor');
      process.exit(1);
    }
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  try {
    await app.listen({ host: env.HOST, port: env.PORT });
    app.log.info(`Servidor escuchando en http://${env.HOST}:${env.PORT}`);
  } catch (error) {
    app.log.error(error, 'No se pudo iniciar el servidor');
    await prisma.$disconnect();
    process.exit(1);
  }
}

void start();
