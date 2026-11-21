import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  getAuthenticatedUserId,
  requireAuth,
} from '../../../shared/security/auth-guard.js';
import type {
  GetAnalyticsSummaryUseCase,
  GetExerciseProgressUseCase,
  GetPersonalRecordsUseCase,
} from '../application/analytics.use-cases.js';
import {
  exerciseProgressParamsSchema,
  exerciseProgressQuerySchema,
} from './analytics.schemas.js';

export interface AnalyticsRoutesDeps {
  getAnalyticsSummaryUseCase: GetAnalyticsSummaryUseCase;
  getExerciseProgressUseCase: GetExerciseProgressUseCase;
  getPersonalRecordsUseCase: GetPersonalRecordsUseCase;
}

export function registerAnalyticsRoutes(
  fastify: FastifyInstance,
  deps: AnalyticsRoutesDeps,
): void {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.get(
    '/summary',
    {
      preHandler: [requireAuth],
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const summary = await deps.getAnalyticsSummaryUseCase.execute(userId);
      return { data: summary };
    },
  );

  app.get(
    '/exercises/:exerciseId/progress',
    {
      preHandler: [requireAuth],
      schema: {
        params: exerciseProgressParamsSchema,
        querystring: exerciseProgressQuerySchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const report = await deps.getExerciseProgressUseCase.execute({
        userId,
        exerciseId: request.params.exerciseId,
        days: request.query.days,
      });
      return { data: report };
    },
  );

  app.get(
    '/prs',
    {
      preHandler: [requireAuth],
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const records = await deps.getPersonalRecordsUseCase.execute(userId);
      return { data: records };
    },
  );
}
