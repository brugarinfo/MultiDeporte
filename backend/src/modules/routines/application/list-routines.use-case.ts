import type { RoutineEntity } from '../domain/routine.entity.js';
import type { IRoutineRepository } from '../domain/routine.repository.interface.js';

export class ListRoutinesUseCase {
  constructor(private readonly routineRepository: IRoutineRepository) {}

  public async execute(
    userId: string,
    includeArchived = false,
  ): Promise<RoutineEntity[]> {
    return this.routineRepository.findAllByUserId(userId, includeArchived);
  }
}
