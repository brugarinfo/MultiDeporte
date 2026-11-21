import type { SetType, WeightUnit, WorkoutStatus } from '@prisma/client';
import type {
  ExerciseLastPerformance,
  LogSetResult,
  PaginatedWorkoutHistory,
  WorkoutSessionEntity,
  WorkoutSetEntity,
} from './workout.entity.js';

export interface IWorkoutRepository {
  findActiveSessionByUserId(userId: string): Promise<WorkoutSessionEntity | null>;
  findByIdAndUserId(
    sessionId: string,
    userId: string,
  ): Promise<WorkoutSessionEntity | null>;
  createSession(input: {
    userId: string;
    routineId?: string | null;
    title: string;
    notes?: string | null;
  }): Promise<WorkoutSessionEntity>;
  logSetWithPrDetection(input: {
    sessionId: string;
    userId: string;
    exerciseId: string;
    setNumber?: number;
    setType: SetType;
    inputWeight: number;
    inputUnit: WeightUnit;
    weightKg: number;
    reps: number;
    volumeKg: number;
    estimated1RmKg: number;
    notes?: string | null;
  }): Promise<LogSetResult | null>;
  updateSet(input: {
    sessionId: string;
    setId: string;
    userId: string;
    setType?: SetType;
    inputWeight?: number;
    inputUnit?: WeightUnit;
    weightKg?: number;
    reps?: number;
    volumeKg?: number;
    estimated1RmKg?: number;
    notes?: string | null;
  }): Promise<{ set: WorkoutSetEntity; sessionTotalVolumeKg: number } | null>;
  deleteSet(input: {
    sessionId: string;
    setId: string;
    userId: string;
  }): Promise<{ sessionTotalVolumeKg: number } | null>;
  finishSession(input: {
    sessionId: string;
    userId: string;
    status: Extract<WorkoutStatus, 'COMPLETED' | 'CANCELLED'>;
    notes?: string | null;
  }): Promise<WorkoutSessionEntity | null>;
  listCompletedHistory(input: {
    userId: string;
    page: number;
    limit: number;
    month?: string; // YYYY-MM
  }): Promise<PaginatedWorkoutHistory>;
  deleteSessionByIdAndUserId(
    sessionId: string,
    userId: string,
  ): Promise<boolean>;
  getLastPerformanceForExercises(
    userId: string,
    exerciseIds: string[],
    excludeSessionId?: string,
  ): Promise<Record<string, ExerciseLastPerformance>>;
}
