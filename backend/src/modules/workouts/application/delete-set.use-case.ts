import { AppError } from '../../../shared/errors/app-error.js';
import type { IWorkoutRepository } from '../domain/workout.repository.interface.js';

export class DeleteSetUseCase {
  constructor(private readonly workoutRepository: IWorkoutRepository) {}

  public async execute(input: {
    sessionId: string;
    setId: string;
    userId: string;
  }): Promise<{ sessionTotalVolumeKg: number }> {
    const result = await this.workoutRepository.deleteSet(input);
    if (!result) {
      throw AppError.notFound('La serie solicitada no existe.');
    }
    return result;
  }
}
