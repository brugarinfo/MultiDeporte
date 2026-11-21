import type { FastifyInstance } from 'fastify';
import { prisma } from '../../shared/database/prisma.js';
import {
  GetAnalyticsSummaryUseCase,
  GetExerciseProgressUseCase,
  GetPersonalRecordsUseCase,
} from './application/analytics.use-cases.js';
import { PrismaAnalyticsRepository } from './infrastructure/prisma-analytics.repository.js';
import { registerAnalyticsRoutes } from './presentation/analytics.routes.js';

export async function analyticsModule(fastify: FastifyInstance): Promise<void> {
  const analyticsRepository = new PrismaAnalyticsRepository(prisma);

  registerAnalyticsRoutes(fastify, {
    getAnalyticsSummaryUseCase: new GetAnalyticsSummaryUseCase(analyticsRepository),
    getExerciseProgressUseCase: new GetExerciseProgressUseCase(analyticsRepository),
    getPersonalRecordsUseCase: new GetPersonalRecordsUseCase(analyticsRepository),
  });
}
