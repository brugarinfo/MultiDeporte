import type { FastifyInstance } from 'fastify';
import { prisma } from '../../shared/database/prisma.js';
import { GetExerciseDetailUseCase } from './application/get-exercise-detail.use-case.js';
import { GetExerciseFiltersUseCase } from './application/get-exercise-filters.use-case.js';
import { GetExerciseMediaUseCase } from './application/get-exercise-media.use-case.js';
import { SearchExercisesUseCase } from './application/search-exercises.use-case.js';
import { SyncExercisesUseCase } from './application/sync-exercises.use-case.js';
import { ExerciseDbAdapter } from './infrastructure/exercisedb.adapter.js';
import { LocalMediaStorage } from './infrastructure/local-media.storage.js';
import { PrismaExerciseRepository } from './infrastructure/prisma-exercise.repository.js';
import { registerExerciseRoutes } from './presentation/exercises.routes.js';

export async function exercisesModule(fastify: FastifyInstance): Promise<void> {
  const exerciseRepository = new PrismaExerciseRepository(prisma);
  const exerciseProvider = new ExerciseDbAdapter();
  const localMediaStorage = new LocalMediaStorage();

  const searchExercisesUseCase = new SearchExercisesUseCase(exerciseRepository);
  const getExerciseDetailUseCase = new GetExerciseDetailUseCase(
    exerciseRepository,
  );
  const getExerciseFiltersUseCase = new GetExerciseFiltersUseCase(
    exerciseRepository,
  );
  const syncExercisesUseCase = new SyncExercisesUseCase(
    exerciseProvider,
    exerciseRepository,
    localMediaStorage,
  );
  const getExerciseMediaUseCase = new GetExerciseMediaUseCase(
    exerciseProvider,
    exerciseRepository,
    localMediaStorage,
  );

  registerExerciseRoutes(fastify, {
    searchExercisesUseCase,
    getExerciseDetailUseCase,
    getExerciseFiltersUseCase,
    syncExercisesUseCase,
    getExerciseMediaUseCase,
    isProviderConfigured: () => exerciseProvider.isConfigured(),
  });
}
