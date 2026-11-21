import type { WorkoutSessionEntity } from '../domain/workout.entity.js';
import type { IWorkoutRepository } from '../domain/workout.repository.interface.js';

export class GetActiveWorkoutUseCase {
  constructor(private readonly workoutRepository: IWorkoutRepository) {}

  public async execute(userId: string): Promise<WorkoutSessionEntity | null> {
    const session =
      await this.workoutRepository.findActiveSessionByUserId(userId);
    if (!session) return null;

    const exerciseIds = Array.from(
      new Set([
        ...(session.routineExercises?.map((e) => e.exerciseId) ?? []),
        ...session.sets.map((s) => s.exerciseId),
      ]),
    );

    const lastPerformanceByExercise =
      await this.workoutRepository.getLastPerformanceForExercises(
        userId,
        exerciseIds,
        session.id,
      );

    return {
      ...session,
      lastPerformanceByExercise,
    };
  }
}
