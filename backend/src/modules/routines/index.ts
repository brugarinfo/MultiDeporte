import type { FastifyInstance } from 'fastify';
import { prisma } from '../../shared/database/prisma.js';
import { PrismaExerciseRepository } from '../exercises/infrastructure/prisma-exercise.repository.js';
import { PrismaProfileRepository } from '../profile/infrastructure/prisma-profile.repository.js';
import { ApplySuggestedSplitUseCase } from './application/apply-suggested-split.use-case.js';
import { CreateRoutineUseCase } from './application/create-routine.use-case.js';
import { DeleteRoutineUseCase } from './application/delete-routine.use-case.js';
import { GenerateRoutineSuggestionUseCase } from './application/generate-routine-suggestion.use-case.js';
import { GetRoutineUseCase } from './application/get-routine.use-case.js';
import { ListRoutinesUseCase } from './application/list-routines.use-case.js';
import { UpdateRoutineUseCase } from './application/update-routine.use-case.js';
import { RoutineStrategyRegistry } from './domain/strategies/strategy.registry.js';
import { PrismaRoutineRepository } from './infrastructure/prisma-routine.repository.js';
import { registerRoutineRoutes } from './presentation/routines.routes.js';

export async function routinesModule(fastify: FastifyInstance): Promise<void> {
  const routineRepository = new PrismaRoutineRepository(prisma);
  const exerciseRepository = new PrismaExerciseRepository(prisma);
  const profileRepository = new PrismaProfileRepository(prisma);
  const strategyRegistry = new RoutineStrategyRegistry();

  registerRoutineRoutes(fastify, {
    generateRoutineSuggestionUseCase: new GenerateRoutineSuggestionUseCase(
      profileRepository,
      exerciseRepository,
      routineRepository,
      strategyRegistry,
    ),
    applySuggestedSplitUseCase: new ApplySuggestedSplitUseCase(
      routineRepository,
      exerciseRepository,
    ),
    createRoutineUseCase: new CreateRoutineUseCase(
      routineRepository,
      exerciseRepository,
    ),
    listRoutinesUseCase: new ListRoutinesUseCase(routineRepository),
    getRoutineUseCase: new GetRoutineUseCase(routineRepository),
    updateRoutineUseCase: new UpdateRoutineUseCase(
      routineRepository,
      exerciseRepository,
    ),
    deleteRoutineUseCase: new DeleteRoutineUseCase(routineRepository),
  });
}
