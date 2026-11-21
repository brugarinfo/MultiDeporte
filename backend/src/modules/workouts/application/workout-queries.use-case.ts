import { AppError } from '../../../shared/errors/app-error.js';
import type {
  ExerciseLastPerformance,
  PaginatedWorkoutHistory,
  WorkoutSessionEntity,
} from '../domain/workout.entity.js';
import type { IWorkoutRepository } from '../domain/workout.repository.interface.js';

export class ListWorkoutsUseCase {
  constructor(private readonly workoutRepository: IWorkoutRepository) {}

  public async execute(input: {
    userId: string;
    page: number;
    limit: number;
    month?: string;
  }): Promise<PaginatedWorkoutHistory> {
    return this.workoutRepository.listCompletedHistory(input);
  }
}

export class DeleteWorkoutUseCase {
  constructor(private readonly workoutRepository: IWorkoutRepository) {}

  public async execute(sessionId: string, userId: string): Promise<void> {
    const deleted = await this.workoutRepository.deleteSessionByIdAndUserId(
      sessionId,
      userId,
    );
    if (!deleted) {
      throw AppError.notFound('Sesión de entrenamiento no encontrada.');
    }
  }
}

export class GetWorkoutDetailUseCase {
  constructor(private readonly workoutRepository: IWorkoutRepository) {}

  public async execute(
    sessionId: string,
    userId: string,
  ): Promise<WorkoutSessionEntity> {
    const session = await this.workoutRepository.findByIdAndUserId(
      sessionId,
      userId,
    );
    if (!session) {
      throw AppError.notFound('Sesión de entrenamiento no encontrada.');
    }
    return session;
  }
}

export class GetExerciseLastPerformanceUseCase {
  constructor(private readonly workoutRepository: IWorkoutRepository) {}

  public async execute(
    userId: string,
    exerciseId: string,
  ): Promise<ExerciseLastPerformance | null> {
    const map = await this.workoutRepository.getLastPerformanceForExercises(
      userId,
      [exerciseId],
    );
    return map[exerciseId] ?? null;
  }
}
