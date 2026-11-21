import type { SetType, WeightUnit } from '@prisma/client';
import { AppError } from '../../../shared/errors/app-error.js';
import type { IExerciseRepository } from '../../exercises/domain/exercise.repository.interface.js';
import {
  calculateEpley1Rm,
  calculateSetVolumeKg,
  convertToKg,
} from '../domain/epley.calculator.js';
import type { LogSetResult } from '../domain/workout.entity.js';
import type { IWorkoutRepository } from '../domain/workout.repository.interface.js';

export interface LogSetInput {
  sessionId: string;
  userId: string;
  exerciseId: string;
  setNumber?: number;
  setType: SetType;
  weight: number;
  unit: WeightUnit;
  reps: number;
  notes?: string | null;
}

export class LogSetUseCase {
  constructor(
    private readonly workoutRepository: IWorkoutRepository,
    private readonly exerciseRepository: IExerciseRepository,
  ) {}

  public async execute(input: LogSetInput): Promise<LogSetResult> {
    const exercise = await this.exerciseRepository.findById(input.exerciseId);
    if (!exercise) {
      throw AppError.notFound('El ejercicio seleccionado no existe.');
    }

    const weightKg = convertToKg(input.weight, input.unit);
    const volumeKg = calculateSetVolumeKg(weightKg, input.reps);
    const estimated1RmKg = calculateEpley1Rm(weightKg, input.reps);

    const result = await this.workoutRepository.logSetWithPrDetection({
      sessionId: input.sessionId,
      userId: input.userId,
      exerciseId: input.exerciseId,
      setNumber: input.setNumber,
      setType: input.setType,
      inputWeight: input.weight,
      inputUnit: input.unit,
      weightKg,
      reps: input.reps,
      volumeKg,
      estimated1RmKg,
      notes: input.notes?.trim() ?? null,
    });

    if (!result) {
      throw AppError.notFound(
        'No se encontró una sesión de entrenamiento activa para registrar la serie.',
      );
    }

    return result;
  }
}
