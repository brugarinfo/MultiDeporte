import type { RoutineSource, SportType } from '@prisma/client';

export interface RoutineExerciseEntity {
  id: string;
  routineId: string;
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
    bodyPart: string;
    bodyPartEs: string;
    targetMuscle: string;
    targetMuscleEs: string;
    equipment: string;
    equipmentEs: string;
    mediaUrl: string;
    isCompound: boolean;
  };
}

export interface RoutineEntity {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  splitGroupId: string | null;
  splitName: string | null;
  dayNumber: number | null;
  source: RoutineSource;
  sportContext: SportType | null;
  estimatedMinutes: number | null;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
  exercises: RoutineExerciseEntity[];
}

export interface RoutineExerciseInput {
  exerciseId: string;
  orderIndex: number;
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  notes?: string | null;
}

export interface CreateRoutineInput {
  name: string;
  description?: string | null;
  splitGroupId?: string | null;
  splitName?: string | null;
  dayNumber?: number | null;
  source?: RoutineSource;
  sportContext?: SportType | null;
  estimatedMinutes?: number | null;
  exercises: RoutineExerciseInput[];
}

export interface UpdateRoutineInput {
  name?: string;
  description?: string | null;
  dayNumber?: number | null;
  estimatedMinutes?: number | null;
  isArchived?: boolean;
  exercises?: RoutineExerciseInput[];
}
