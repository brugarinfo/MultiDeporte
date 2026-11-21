import type { PersonalRecordType } from '@prisma/client';

export interface ExerciseProgressPoint {
  sessionId: string;
  date: string; // YYYY-MM-DD
  completedAt: Date;
  maxWeightKg: number;
  totalVolumeKg: number;
  estimated1RmKg: number;
  totalSets: number;
  totalReps: number;
}

export interface ExerciseProgressReport {
  exercise: {
    id: string;
    name: string;
    nameEs: string;
    bodyPartEs: string;
    targetMuscleEs: string;
    equipmentEs: string;
    mediaUrl: string;
  };
  points: ExerciseProgressPoint[];
  personalRecords: {
    maxWeightKg: number | null;
    estimated1RmKg: number | null;
    maxSetVolumeKg: number | null;
  };
}

export interface PersonalRecordItem {
  id: string;
  exerciseId: string;
  exerciseNameEs: string;
  bodyPartEs: string;
  targetMuscleEs: string;
  recordType: PersonalRecordType;
  recordLabelEs: string;
  valueKg: number;
  reps: number | null;
  achievedAt: Date;
}

export interface TrainedExerciseOption {
  exerciseId: string;
  nameEs: string;
  bodyPartEs: string;
  targetMuscleEs: string;
  sessionsCount: number;
  lastTrainedAt: Date;
}

export interface MonthlyProgressItem {
  monthKey: string; // YYYY-MM
  shortLabelEs: string; // Ej. Nov 26
  fullLabelEs: string; // Ej. Noviembre 2026
  sessionsCount: number;
  totalVolumeKg: number;
  totalSets: number;
  totalDurationSeconds: number;
  prCount: number;
  avgVolumePerSessionKg: number;
  deltaVolumePct: number | null;
}

export interface AnalyticsSummary {
  totalCompletedWorkouts: number;
  workoutsLast7Days: number;
  workoutsLast30Days: number;
  totalVolumeKg: number;
  totalSetsLogged: number;
  totalPersonalRecords: number;
  weeklyVolumeTrend: Array<{
    weekStart: string;
    volumeKg: number;
    sessions: number;
  }>;
  monthlyProgress: MonthlyProgressItem[];
  trainedExercises: TrainedExerciseOption[];
}

export interface IAnalyticsRepository {
  getSummaryByUserId(userId: string): Promise<AnalyticsSummary>;
  getExerciseProgressByUserId(input: {
    userId: string;
    exerciseId: string;
    sinceDate?: Date;
  }): Promise<ExerciseProgressReport | null>;
  getPersonalRecordsByUserId(userId: string): Promise<PersonalRecordItem[]>;
}
