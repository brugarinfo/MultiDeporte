import Fastify, { type FastifyInstance } from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { env } from './config/env.js';
import { SPORTS_CATALOG, GOAL_LABELS, LEVEL_LABELS } from './config/sports-catalog.js';
import { analyticsModule } from './modules/analytics/index.js';
import { authModule } from './modules/auth/index.js';
import { exercisesModule } from './modules/exercises/index.js';
import { profileModule } from './modules/profile/index.js';
import { routinesModule } from './modules/routines/index.js';
import { workoutsModule } from './modules/workouts/index.js';
import { globalErrorHandler } from './shared/errors/error-handler.js';
import { securityPlugin } from './shared/plugins/security.plugin.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'production'
        ? { level: 'info' }
        : {
            level: 'info',
          },
    trustProxy: env.NODE_ENV === 'production',
    bodyLimit: 1_048_576, // 1 MiB máx por petición
  });

  // Integración de Zod estricto para validación y serialización
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(globalErrorHandler);

  // Capa base de ciberseguridad (Helmet, CORS restrictivo, Cookies, Rate Limiting)
  await app.register(securityPlugin);

  // Healthcheck público
  app.get('/api/v1/health', async () => ({
    status: 'ok',
    service: 'multideporte-api',
    timestamp: new Date().toISOString(),
  }));

  // Catálogo público de deportes, objetivos y niveles en español
  app.get('/api/v1/catalog/sports', async () => ({
    data: {
      sports: SPORTS_CATALOG,
      goals: Object.entries(GOAL_LABELS).map(([code, label]) => ({ code, label })),
      levels: Object.entries(LEVEL_LABELS).map(([code, label]) => ({ code, label })),
    },
  }));

  // Módulos independientes (Fastify plugins)
  await app.register(authModule, { prefix: '/api/v1/auth' });
  await app.register(profileModule, { prefix: '/api/v1/profile' });
  await app.register(exercisesModule, { prefix: '/api/v1/exercises' });
  await app.register(routinesModule, { prefix: '/api/v1/routines' });
  await app.register(workoutsModule, { prefix: '/api/v1/workouts' });
  await app.register(analyticsModule, { prefix: '/api/v1/analytics' });

  return app;
}
