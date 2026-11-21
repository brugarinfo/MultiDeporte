import { AppError } from '../../../shared/errors/app-error.js';
import type { IExerciseRepository } from '../../exercises/domain/exercise.repository.interface.js';
import type {
  CreateRoutineInput,
  RoutineEntity,
} from '../domain/routine.entity.js';
import type { IRoutineRepository } from '../domain/routine.repository.interface.js';

export class CreateRoutineUseCase {
  constructor(
    private readonly routineRepository: IRoutineRepository,
    private readonly exerciseRepository: IExerciseRepository,
  ) {}

  public async execute(
    userId: string,
    input: CreateRoutineInput,
  ): Promise<RoutineEntity> {
    const uniqueExerciseIds = Array.from(
      new Set(input.exercises.map((ex) => ex.exerciseId)),
    );
    const found = await this.exerciseRepository.findByIds(uniqueExerciseIds);

    if (found.length !== uniqueExerciseIds.length) {
      throw AppError.badRequest(
        'Uno o más ejercicios incluidos en la rutina no existen en el catálogo.',
      );
    }

    return this.routineRepository.create(userId, {
      ...input,
      name: input.name.trim(),
      description: input.description?.trim() ?? null,
      source: 'CUSTOM',
    });
  }
}
