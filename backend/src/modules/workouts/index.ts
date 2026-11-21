import type { FastifyInstance } from 'fastify';
import { prisma } from '../../shared/database/prisma.js';
import { PrismaExerciseRepository } from '../exercises/infrastructure/prisma-exercise.repository.js';
import { PrismaRoutineRepository } from '../routines/infrastructure/prisma-routine.repository.js';
import { DeleteSetUseCase } from './application/delete-set.use-case.js';
import { FinishWorkoutUseCase } from './application/finish-workout.use-case.js';
import { GetActiveWorkoutUseCase } from './application/get-active-workout.use-case.js';
import { LogSetUseCase } from './application/log-set.use-case.js';
import { StartWorkoutUseCase } from './application/start-workout.use-case.js';
import { UpdateSetUseCase } from './application/update-set.use-case.js';
import {
  DeleteWorkoutUseCase,
  GetExerciseLastPerformanceUseCase,
  GetWorkoutDetailUseCase,
  ListWorkoutsUseCase,
} from './application/workout-queries.use-case.js';
import { PrismaWorkoutRepository } from './infrastructure/prisma-workout.repository.js';
import { registerWorkoutRoutes } from './presentation/workouts.routes.js';

export async function workoutsModule(fastify: FastifyInstance): Promise<void> {
  const workoutRepository = new PrismaWorkoutRepository(prisma);
  const routineRepository = new PrismaRoutineRepository(prisma);
  const exerciseRepository = new PrismaExerciseRepository(prisma);

  registerWorkoutRoutes(fastify, {
    startWorkoutUseCase: new StartWorkoutUseCase(
      workoutRepository,
      routineRepository,
    ),
    getActiveWorkoutUseCase: new GetActiveWorkoutUseCase(workoutRepository),
    logSetUseCase: new LogSetUseCase(workoutRepository, exerciseRepository),
    updateSetUseCase: new UpdateSetUseCase(workoutRepository),
    deleteSetUseCase: new DeleteSetUseCase(workoutRepository),
    finishWorkoutUseCase: new FinishWorkoutUseCase(workoutRepository),
    listWorkoutsUseCase: new ListWorkoutsUseCase(workoutRepository),
    deleteWorkoutUseCase: new DeleteWorkoutUseCase(workoutRepository),
    getWorkoutDetailUseCase: new GetWorkoutDetailUseCase(workoutRepository),
    getExerciseLastPerformanceUseCase: new GetExerciseLastPerformanceUseCase(
      workoutRepository,
    ),
  });
}
