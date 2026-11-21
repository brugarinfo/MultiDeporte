import crypto from 'node:crypto';
import type { SportType } from '@prisma/client';
import { AppError } from '../../../shared/errors/app-error.js';
import type { IExerciseRepository } from '../../exercises/domain/exercise.repository.interface.js';
import type {
  RoutineEntity,
  RoutineExerciseInput,
} from '../domain/routine.entity.js';
import type { IRoutineRepository } from '../domain/routine.repository.interface.js';

export interface ApplySuggestedSplitInput {
  splitName: string;
  sportContext?: SportType | null;
  routines: Array<{
    name: string;
    description?: string | null;
    dayNumber: number;
    estimatedMinutes?: number | null;
    exercises: RoutineExerciseInput[];
  }>;
}

export class ApplySuggestedSplitUseCase {
  constructor(
    private readonly routineRepository: IRoutineRepository,
    private readonly exerciseRepository: IExerciseRepository,
  ) {}

  public async execute(
    userId: string,
    input: ApplySuggestedSplitInput,
  ): Promise<RoutineEntity[]> {
    const allExerciseIds = Array.from(
      new Set(
        input.routines.flatMap((routine) =>
          routine.exercises.map((ex) => ex.exerciseId),
        ),
      ),
    );

    const existing = await this.exerciseRepository.findByIds(allExerciseIds);
    if (existing.length !== allExerciseIds.length) {
      throw AppError.badRequest(
        'Uno o más ejercicios seleccionados no existen en el catálogo.',
      );
    }

    const splitGroupId = crypto.randomUUID();
    return this.routineRepository.createMany(
      userId,
      input.routines.map((routine) => ({
        name: routine.name.trim(),
        description: routine.description?.trim() ?? null,
        splitGroupId,
        splitName: input.splitName.trim(),
        dayNumber: routine.dayNumber,
        source: 'GENERATED',
        sportContext: input.sportContext ?? null,
        estimatedMinutes: routine.estimatedMinutes ?? null,
        exercises: routine.exercises,
      })),
    );
  }
}
