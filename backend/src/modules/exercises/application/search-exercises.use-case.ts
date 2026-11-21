import type {
  ExerciseSearchQuery,
  PaginatedExercises,
} from '../domain/exercise.entity.js';
import type { IExerciseRepository } from '../domain/exercise.repository.interface.js';

export class SearchExercisesUseCase {
  constructor(private readonly exerciseRepository: IExerciseRepository) {}

  public async execute(query: ExerciseSearchQuery): Promise<PaginatedExercises> {
    return this.exerciseRepository.search(query);
  }
}
