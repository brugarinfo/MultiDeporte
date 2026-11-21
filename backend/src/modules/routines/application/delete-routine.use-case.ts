import { AppError } from '../../../shared/errors/app-error.js';
import type { IRoutineRepository } from '../domain/routine.repository.interface.js';

export class DeleteRoutineUseCase {
  constructor(private readonly routineRepository: IRoutineRepository) {}

  public async execute(id: string, userId: string): Promise<void> {
    const deleted = await this.routineRepository.deleteByIdAndUserId(id, userId);
    if (!deleted) {
      throw AppError.notFound('Rutina no encontrada.');
    }
  }
}
