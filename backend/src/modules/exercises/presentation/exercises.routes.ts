import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { requireAuth } from '../../../shared/security/auth-guard.js';
import type { GetExerciseDetailUseCase } from '../application/get-exercise-detail.use-case.js';
import type { GetExerciseFiltersUseCase } from '../application/get-exercise-filters.use-case.js';
import type { GetExerciseMediaUseCase } from '../application/get-exercise-media.use-case.js';
import type { SearchExercisesUseCase } from '../application/search-exercises.use-case.js';
import type { SyncExercisesUseCase } from '../application/sync-exercises.use-case.js';
import {
  exerciseIdParamsSchema,
  exerciseMediaQuerySchema,
  searchExercisesQuerySchema,
  syncExercisesBodySchema,
} from './exercises.schemas.js';

export interface ExercisesRoutesDeps {
  searchExercisesUseCase: SearchExercisesUseCase;
  getExerciseDetailUseCase: GetExerciseDetailUseCase;
  getExerciseFiltersUseCase: GetExerciseFiltersUseCase;
  syncExercisesUseCase: SyncExercisesUseCase;
  getExerciseMediaUseCase: GetExerciseMediaUseCase;
  isProviderConfigured: () => boolean;
}

export function registerExerciseRoutes(
  fastify: FastifyInstance,
  deps: ExercisesRoutesDeps,
): void {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  // Búsqueda y filtrado sobre el caché local en PostgreSQL (nunca golpea la API externa)
  app.get(
    '/',
    {
      preHandler: [requireAuth],
      schema: {
        querystring: searchExercisesQuerySchema,
      },
    },
    async (request) => {
      const result = await deps.searchExercisesUseCase.execute(request.query);
      return {
        data: result.items.map(({ gifUrl: _externalGifUrl, ...safeExercise }) => safeExercise),
        pagination: result.pagination,
        providerConfigured: deps.isProviderConfigured(),
      };
    },
  );

  // Filtros disponibles en español (grupos musculares, músculos objetivo y equipamiento)
  app.get(
    '/filters',
    {
      preHandler: [requireAuth],
    },
    async () => {
      const filters = await deps.getExerciseFiltersUseCase.execute();
      return { data: filters };
    },
  );

  // Ficha detallada de un ejercicio
  app.get(
    '/:id',
    {
      preHandler: [requireAuth],
      schema: {
        params: exerciseIdParamsSchema,
      },
    },
    async (request) => {
      const exercise = await deps.getExerciseDetailUseCase.execute(request.params.id);
      const { gifUrl: _externalGifUrl, ...safeExercise } = exercise;
      return { data: safeExercise };
    },
  );

  // Sirve el GIF animado (o miniatura ?variant=thumb) directamente desde el sistema local
  app.get(
    '/:id/media',
    {
      preHandler: [requireAuth],
      schema: {
        params: exerciseIdParamsSchema,
        querystring: exerciseMediaQuerySchema,
      },
    },
    async (request, reply) => {
      const result = await deps.getExerciseMediaUseCase.execute(
        request.params.id,
        request.query.variant,
      );

      if (result.kind === 'redirect') {
        return reply
          .header('Cache-Control', 'private, max-age=3600')
          .redirect(result.url);
      }

      return reply
        .header('Content-Type', result.media.contentType)
        .header('Cache-Control', 'private, max-age=604800')
        .send(result.media.buffer);
    },
  );

  // Sincronización controlada contra ExerciseDB con rate-limit estricto + cooldown en DB
  app.post(
    '/sync',
    {
      preHandler: [requireAuth],
      config: {
        rateLimit: {
          max: 3,
          timeWindow: '15 minutes',
        },
      },
      schema: {
        body: syncExercisesBodySchema,
      },
    },
    async (request, reply) => {
      const result = await deps.syncExercisesUseCase.execute(request.body);
      return reply.status(200).send({
        message: `Catálogo sincronizado correctamente (${result.syncedCount} ejercicios actualizados).`,
        data: result,
      });
    },
  );
}
