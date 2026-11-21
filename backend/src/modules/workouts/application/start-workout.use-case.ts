import { AppError } from '../../../shared/errors/app-error.js';
import type { IRoutineRepository } from '../../routines/domain/routine.repository.interface.js';
import type { WorkoutSessionEntity } from '../domain/workout.entity.js';
import type { IWorkoutRepository } from '../domain/workout.repository.interface.js';

export class StartWorkoutUseCase {
  constructor(
    private readonly workoutRepository: IWorkoutRepository,
    private readonly routineRepository: IRoutineRepository,
  ) {}

  public async execute(
    userId: string,
    input: { routineId?: string | null; title?: string; notes?: string | null },
  ): Promise<WorkoutSessionEntity> {
    const existingActive =
      await this.workoutRepository.findActiveSessionByUserId(userId);

    if (existingActive) {
      throw AppError.conflict(
        'Ya tienes un entrenamiento en curso. Finalízalo o cancélalo antes de iniciar uno nuevo.',
      );
    }

    let resolvedTitle = input.title?.trim() ?? 'Entrenamiento libre';
    let routineExerciseIds: string[] = [];

    if (input.routineId) {
      const routine = await this.routineRepository.findByIdAndUserId(
        input.routineId,
        userId,
      );
      if (!routine) {
        throw AppError.notFound('La rutina seleccionada no existe.');
      }
      resolvedTitle = input.title?.trim() || routine.name;
      routineExerciseIds = routine.exercises.map((ex) => ex.exerciseId);
    }

    const session = await this.workoutRepository.createSession({
      userId,
      routineId: input.routineId ?? null,
      title: resolvedTitle,
      notes: input.notes?.trim() ?? null,
    });

    const lastPerformanceByExercise =
      routineExerciseIds.length > 0
        ? await this.workoutRepository.getLastPerformanceForExercises(
            userId,
            routineExerciseIds,
            session.id,
          )
        : {};

    return {
      ...session,
      lastPerformanceByExercise,
    };
  }
}
