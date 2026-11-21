import crypto from 'node:crypto';
import type { ExperienceLevel, SportType, TrainingGoal } from '@prisma/client';
import { AppError } from '../../../shared/errors/app-error.js';
import type { IExerciseRepository } from '../../exercises/domain/exercise.repository.interface.js';
import type { IProfileRepository } from '../../profile/domain/profile.repository.interface.js';
import type { RoutineEntity } from '../domain/routine.entity.js';
import type { IRoutineRepository } from '../domain/routine.repository.interface.js';
import type { GeneratedSplitPlan } from '../domain/strategies/routine-strategy.interface.js';
import type { RoutineStrategyRegistry } from '../domain/strategies/strategy.registry.js';

export interface GenerateRoutineOptions {
  sport?: SportType;
  daysPerWeek?: number;
  sessionDurationMin?: number;
  goal?: TrainingGoal;
  experienceLevel?: ExperienceLevel;
  save?: boolean;
}

export interface GenerateRoutineResult {
  suggestion: GeneratedSplitPlan;
  savedRoutines?: RoutineEntity[];
}

export class GenerateRoutineSuggestionUseCase {
  constructor(
    private readonly profileRepository: IProfileRepository,
    private readonly exerciseRepository: IExerciseRepository,
    private readonly routineRepository: IRoutineRepository,
    private readonly strategyRegistry: RoutineStrategyRegistry,
  ) {}

  public async execute(
    userId: string,
    options: GenerateRoutineOptions = {},
  ): Promise<GenerateRoutineResult> {
    const profile = await this.profileRepository.findByUserId(userId);
    const catalog = await this.exerciseRepository.findAllActive();

    if (catalog.length === 0) {
      throw AppError.badRequest(
        'El catálogo de ejercicios está vacío. Ejecuta la sincronización o carga inicial antes de generar rutinas.',
      );
    }

    const input = {
      sport: options.sport ?? profile?.primarySport ?? 'BODYBUILDING',
      daysPerWeek: options.daysPerWeek ?? profile?.daysPerWeek ?? 3,
      sessionDurationMin:
        options.sessionDurationMin ?? profile?.sessionDurationMin ?? 60,
      goal: options.goal ?? profile?.goal ?? 'GENERAL_FITNESS',
      experienceLevel:
        options.experienceLevel ?? profile?.experienceLevel ?? 'INTERMEDIATE',
    };

    const strategy = this.strategyRegistry.resolve(input.sport);
    const suggestion = strategy.generate(input, catalog);

    if (!options.save) {
      return { suggestion };
    }

    const splitGroupId = crypto.randomUUID();
    const savedRoutines = await this.routineRepository.createMany(
      userId,
      suggestion.routines.map((day) => ({
        name: day.name,
        description: day.description,
        splitGroupId,
        splitName: suggestion.splitName,
        dayNumber: day.dayNumber,
        source: 'GENERATED',
        sportContext: suggestion.sport,
        estimatedMinutes: day.estimatedMinutes,
        exercises: day.exercises.map((ex, idx) => ({
          exerciseId: ex.exerciseId,
          orderIndex: idx,
          targetSets: ex.targetSets,
          minReps: ex.minReps,
          maxReps: ex.maxReps,
          restSeconds: ex.restSeconds,
          notes: ex.notes,
        })),
      })),
    );

    return { suggestion, savedRoutines };
  }
}
