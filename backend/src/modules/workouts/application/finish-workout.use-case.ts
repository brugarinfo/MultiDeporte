import { AppError } from '../../../shared/errors/app-error.js';
import type { WorkoutSessionEntity } from '../domain/workout.entity.js';
import type { IWorkoutRepository } from '../domain/workout.repository.interface.js';

export class FinishWorkoutUseCase {
  constructor(private readonly workoutRepository: IWorkoutRepository) {}

  public async execute(input: {
    sessionId: string;
    userId: string;
    status: 'COMPLETED' | 'CANCELLED';
    notes?: string | null;
  }): Promise<WorkoutSessionEntity> {
    const finished = await this.workoutRepository.finishSession({
      sessionId: input.sessionId,
      userId: input.userId,
      status: input.status,
      notes: input.notes !== undefined ? (input.notes?.trim() ?? null) : undefined,
    });

    if (!finished) {
      throw AppError.notFound(
        'No se encontró la sesión en progreso para finalizar.',
      );
    }

    return finished;
  }
}
