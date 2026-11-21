import type { ExerciseFilters } from '../domain/exercise.entity.js';
import type { IExerciseRepository } from '../domain/exercise.repository.interface.js';

export class GetExerciseFiltersUseCase {
  constructor(private readonly exerciseRepository: IExerciseRepository) {}

  public async execute(): Promise<ExerciseFilters> {
    return this.exerciseRepository.getFilters();
  }
}
