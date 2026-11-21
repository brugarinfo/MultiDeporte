import type { SetType, WeightUnit } from '@prisma/client';
import { AppError } from '../../../shared/errors/app-error.js';
import {
  calculateEpley1Rm,
  calculateSetVolumeKg,
  convertToKg,
} from '../domain/epley.calculator.js';
import type { WorkoutSetEntity } from '../domain/workout.entity.js';
import type { IWorkoutRepository } from '../domain/workout.repository.interface.js';

export class UpdateSetUseCase {
  constructor(private readonly workoutRepository: IWorkoutRepository) {}

  public async execute(input: {
    sessionId: string;
    setId: string;
    userId: string;
    setType?: SetType;
    weight: number;
    unit: WeightUnit;
    reps: number;
    notes?: string | null;
  }): Promise<{ set: WorkoutSetEntity; sessionTotalVolumeKg: number }> {
    const weightKg = convertToKg(input.weight, input.unit);
    const volumeKg = calculateSetVolumeKg(weightKg, input.reps);
    const estimated1RmKg = calculateEpley1Rm(weightKg, input.reps);

    const updated = await this.workoutRepository.updateSet({
      sessionId: input.sessionId,
      setId: input.setId,
      userId: input.userId,
      setType: input.setType,
      inputWeight: input.weight,
      inputUnit: input.unit,
      weightKg,
      reps: input.reps,
      volumeKg,
      estimated1RmKg,
      notes: input.notes !== undefined ? (input.notes?.trim() ?? null) : undefined,
    });

    if (!updated) {
      throw AppError.notFound('La serie solicitada no existe.');
    }

    return updated;
  }
}
