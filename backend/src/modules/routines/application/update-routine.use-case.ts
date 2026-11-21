import { AppError } from '../../../shared/errors/app-error.js';
import type { IExerciseRepository } from '../../exercises/domain/exercise.repository.interface.js';
import type {
  RoutineEntity,
  UpdateRoutineInput,
} from '../domain/routine.entity.js';
import type { IRoutineRepository } from '../domain/routine.repository.interface.js';

export class UpdateRoutineUseCase {
  constructor(
    private readonly routineRepository: IRoutineRepository,
    private readonly exerciseRepository: IExerciseRepository,
  ) {}

  public async execute(
    id: string,
    userId: string,
    input: UpdateRoutineInput,
  ): Promise<RoutineEntity> {
    if (input.exercises && input.exercises.length > 0) {
      const uniqueIds = Array.from(
        new Set(input.exercises.map((ex) => ex.exerciseId)),
      );
      const existing = await this.exerciseRepository.findByIds(uniqueIds);
      if (existing.length !== uniqueIds.length) {
        throw AppError.badRequest(
          'Uno o más ejercicios seleccionados no existen en el catálogo.',
        );
      }
    }

    const updated = await this.routineRepository.updateByIdAndUserId(id, userId, {
      ...input,
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() ?? null }
        : {}),
    });

    if (!updated) {
      throw AppError.notFound('Rutina no encontrada.');
    }

    return updated;
  }
}
