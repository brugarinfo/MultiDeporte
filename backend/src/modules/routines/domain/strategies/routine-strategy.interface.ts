import type { ExperienceLevel, SportType, TrainingGoal } from '@prisma/client';
import type { ExerciseEntity } from '../../../exercises/domain/exercise.entity.js';

export interface RoutineGenerationInput {
  sport: SportType;
  daysPerWeek: number; // 1..7
  sessionDurationMin: number; // ej. 30, 45, 60, 90
  goal: TrainingGoal;
  experienceLevel: ExperienceLevel;
}

export interface GeneratedRoutineExercise {
  exerciseId: string;
  orderIndex: number;
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  notes: string | null;
  exercise: {
    id: string;
    name: string;
    nameEs: string;
    bodyPartEs: string;
    targetMuscleEs: string;
    equipmentEs: string;
    mediaUrl: string;
    isCompound: boolean;
  };
}

export interface GeneratedRoutineDay {
  dayNumber: number;
  name: string;
  description: string;
  estimatedMinutes: number;
  focusTag: string;
  exercises: GeneratedRoutineExercise[];
}

export interface GeneratedSplitPlan {
  splitName: string;
  rationale: string;
  sport: SportType;
  daysPerWeek: number;
  sessionDurationMin: number;
  goal: TrainingGoal;
  experienceLevel: ExperienceLevel;
  routines: GeneratedRoutineDay[];
}

export interface ExerciseSlotRule {
  bodyParts?: string[];
  targetMuscles?: string[];
  keywords?: string[];
  preferCompound?: boolean;
  focusOverride?: 'POWER' | 'PREVENTION' | 'CORE' | 'CONDITIONING';
  note?: string;
}

export interface DayTemplate {
  name: string;
  description: string;
  focusTag: string;
  slots: ExerciseSlotRule[];
}

/**
 * Strategy Pattern: cada estrategia deportiva encapsula cómo dividir la semana
 * y qué patrones de movimiento priorizar según el deporte, días y tiempo.
 */
export interface IRoutineGenerationStrategy {
  readonly supportedSports: readonly SportType[];
  generate(
    input: RoutineGenerationInput,
    catalog: ExerciseEntity[],
  ): GeneratedSplitPlan;
}
