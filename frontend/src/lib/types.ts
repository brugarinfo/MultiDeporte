export type SportType =
  | 'CYCLING'
  | 'RUNNING'
  | 'SWIMMING'
  | 'TRIATHLON'
  | 'ROWING'
  | 'FOOTBALL'
  | 'HOCKEY'
  | 'RUGBY'
  | 'BASKETBALL'
  | 'HANDBALL'
  | 'VOLLEYBALL'
  | 'TENNIS'
  | 'PADEL'
  | 'HYROX'
  | 'CROSS_TRAINING'
  | 'MARTIAL_ARTS'
  | 'BODYBUILDING'
  | 'POWERLIFTING';

export type TrainingGoal =
  | 'STRENGTH'
  | 'HYPERTROPHY'
  | 'ENDURANCE'
  | 'POWER'
  | 'INJURY_PREVENTION'
  | 'GENERAL_FITNESS';

export type ExperienceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type WeightUnit = 'KG' | 'LB';
export type SetType = 'WARMUP' | 'WORKING' | 'DROPSET' | 'FAILURE';

export interface SportProfile {
  primarySport: SportType;
  daysPerWeek: number;
  sessionDurationMin: number;
  goal: TrainingGoal;
  experienceLevel: ExperienceLevel;
  preferredUnit: WeightUnit;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  profile: SportProfile | null;
}

export interface SportCatalogResponse {
  sports: Array<{
    code: SportType;
    label: string;
    category: string;
    description: string;
  }>;
  goals: Array<{ code: TrainingGoal; label: string }>;
  levels: Array<{ code: ExperienceLevel; label: string }>;
}

export interface ExerciseItem {
  id: string;
  externalId: string;
  source: string;
  name: string;
  nameEs: string;
  bodyPart: string;
  bodyPartEs: string;
  targetMuscle: string;
  targetMuscleEs: string;
  secondaryMuscles: string[];
  secondaryMusclesEs: string[];
  equipment: string;
  equipmentEs: string;
  hasMedia?: boolean;
  mediaUrl: string;
  instructions: string[];
  instructionsEs: string[];
  isCompound: boolean;
}

export interface ExerciseFilters {
  bodyParts: Array<{ value: string; label: string; count: number }>;
  targetMuscles: Array<{ value: string; label: string; count: number }>;
  equipments: Array<{ value: string; label: string; count: number }>;
}

export interface RoutineExercise {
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
    bodyPartEs: string;
    targetMuscleEs: string;
    equipmentEs: string;
    mediaUrl: string;
    isCompound: boolean;
  };
}

export interface Routine {
  id: string;
  name: string;
  description: string | null;
  splitGroupId: string | null;
  splitName: string | null;
  dayNumber: number | null;
  source: 'GENERATED' | 'CUSTOM';
  sportContext: SportType | null;
  estimatedMinutes: number | null;
  isArchived: boolean;
  createdAt: string;
  exercises: RoutineExercise[];
}

export interface GeneratedSplitPlan {
  splitName: string;
  rationale: string;
  sport: SportType;
  daysPerWeek: number;
  sessionDurationMin: number;
  goal: TrainingGoal;
  experienceLevel: ExperienceLevel;
  routines: Array<{
    dayNumber: number;
    name: string;
    description: string;
    estimatedMinutes: number;
    focusTag: string;
    exercises: Array<{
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
    }>;
  }>;
}

export interface LastPerformance {
  exerciseId: string;
  lastSessionDate: string;
  bestWeightKg: number;
  bestRepsAtMaxWeight: number;
  sets: Array<{
    setNumber: number;
    inputWeight: number;
    inputUnit: WeightUnit;
    weightKg: number;
    reps: number;
    estimated1RmKg: number;
  }>;
}

export interface WorkoutSet {
  id: string;
  sessionId: string;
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
  completedAt: string;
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

export interface WorkoutSession {
  id: string;
  routineId: string | null;
  title: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  startedAt: string;
  completedAt: string | null;
  durationSeconds: number | null;
  totalVolumeKg: number;
  notes: string | null;
  sets: WorkoutSet[];
  routineExercises?: Array<{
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
  }>;
  lastPerformanceByExercise?: Record<string, LastPerformance>;
}

export interface WorkoutHistoryItem {
  id: string;
  routineId: string | null;
  title: string;
  status: 'COMPLETED';
  startedAt: string;
  completedAt: string | null;
  durationSeconds: number | null;
  totalVolumeKg: number;
  notes: string | null;
  totalSets: number;
  prCount: number;
  exerciseNamesEs: string[];
}

export interface MonthlyProgressItem {
  monthKey: string;
  shortLabelEs: string;
  fullLabelEs: string;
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
  trainedExercises: Array<{
    exerciseId: string;
    nameEs: string;
    bodyPartEs: string;
    targetMuscleEs: string;
    sessionsCount: number;
    lastTrainedAt: string;
  }>;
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
  points: Array<{
    sessionId: string;
    date: string;
    completedAt: string;
    maxWeightKg: number;
    totalVolumeKg: number;
    estimated1RmKg: number;
    totalSets: number;
    totalReps: number;
  }>;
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
  recordType: 'MAX_WEIGHT' | 'ESTIMATED_1RM' | 'MAX_SET_VOLUME';
  recordLabelEs: string;
  valueKg: number;
  reps: number | null;
  achievedAt: string;
}
