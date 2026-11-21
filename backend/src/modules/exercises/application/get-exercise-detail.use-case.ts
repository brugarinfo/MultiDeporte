import { AppError } from '../../../shared/errors/app-error.js';
import type { ExerciseEntity } from '../domain/exercise.entity.js';
import type { IExerciseRepository } from '../domain/exercise.repository.interface.js';
import { buildSpanishInstructions } from '../infrastructure/spanish-translator.js';

export class GetExerciseDetailUseCase {
  constructor(private readonly exerciseRepository: IExerciseRepository) {}

  public async execute(exerciseId: string): Promise<ExerciseEntity> {
    const exercise = await this.exerciseRepository.findById(exerciseId);
    if (!exercise) {
      throw AppError.notFound('El ejercicio solicitado no existe en el catálogo.');
    }

    // Garantiza instrucciones 100% en español persistidas en PostgreSQL
    if (exercise.instructionsEs.length === 0) {
      const generatedEs = buildSpanishInstructions({
        nameEs: exercise.nameEs,
        bodyPartEs: exercise.bodyPartEs,
        targetMuscleEs: exercise.targetMuscleEs,
        equipmentEs: exercise.equipmentEs,
        isCompound: exercise.isCompound,
      });
      await this.exerciseRepository.updateInstructions(exercise.id, generatedEs);
      return {
        ...exercise,
        instructionsEs: generatedEs,
      };
    }

    return exercise;
  }
}
