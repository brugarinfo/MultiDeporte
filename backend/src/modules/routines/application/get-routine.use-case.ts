import { AppError } from '../../../shared/errors/app-error.js';
import type { RoutineEntity } from '../domain/routine.entity.js';
import type { IRoutineRepository } from '../domain/routine.repository.interface.js';

export class GetRoutineUseCase {
  constructor(private readonly routineRepository: IRoutineRepository) {}

  public async execute(id: string, userId: string): Promise<RoutineEntity> {
    const routine = await this.routineRepository.findByIdAndUserId(id, userId);
    if (!routine) {
      throw AppError.notFound('Rutina no encontrada.');
    }
    return routine;
  }
}
