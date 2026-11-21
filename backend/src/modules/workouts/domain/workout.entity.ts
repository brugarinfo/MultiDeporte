import type {
  PersonalRecordType,
  SetType,
  WeightUnit,
  WorkoutStatus,
} from '@prisma/client';

export interface WorkoutSetEntity {
  id: string;
  sessionId: string;
  userId: string;
  exerciseId: string;
  setNumber: number;
  setType: SetType;
  inputWeight: number;
  inputUnit: WeightUnit;
  weightKg: number;
  reps: number;
  volumeKg: number;
  estimated1RmKg: number;
  isPersonalRecord: boolean;
  notes: string | null;
  completedAt: Date;
  exercise: {
    id: string;
    name: string;
    nameEs: string;
    bodyPartEs: string;
    targetMuscleEs: string;
    equipmentEs: string;
    mediaUrl: string;
  };
}

export interface LastPerformanceSet {
  setNumber: number;
  inputWeight: number;
  inputUnit: WeightUnit;
  weightKg: number;
  reps: number;
  estimated1RmKg: number;
}

export interface ExerciseLastPerformance {
  exerciseId: string;
  lastSessionDate: Date;
  bestWeightKg: number;
  bestRepsAtMaxWeight: number;
  sets: LastPerformanceSet[];
}

export interface WorkoutRoutineExercisePreview {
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
  };
}

export interface WorkoutSessionEntity {
  id: string;
  userId: string;
  routineId: string | null;
  title: string;
  status: WorkoutStatus;
  startedAt: Date;
  completedAt: Date | null;
  durationSeconds: number | null;
  totalVolumeKg: number;
  notes: string | null;
  sets: WorkoutSetEntity[];
  routineExercises?: WorkoutRoutineExercisePreview[];
  lastPerformanceByExercise?: Record<string, ExerciseLastPerformance>;
}

export interface WorkoutHistoryItem {
  id: string;
  routineId: string | null;
  title: string;
  status: WorkoutStatus;
  startedAt: Date;
  completedAt: Date | null;
  durationSeconds: number | null;
  totalVolumeKg: number;
  notes: string | null;
  totalSets: number;
  prCount: number;
  exerciseNamesEs: string[];
}

export interface PaginatedWorkoutHistory {
  items: WorkoutHistoryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface LogSetResult {
  set: WorkoutSetEntity;
  newRecords: PersonalRecordType[];
  sessionTotalVolumeKg: number;
}
