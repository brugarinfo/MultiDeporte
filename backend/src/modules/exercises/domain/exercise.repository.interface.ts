import type {
  ExerciseEntity,
  ExerciseFilters,
  ExerciseSearchQuery,
  PaginatedExercises,
  SyncLogEntry,
} from './exercise.entity.js';

export interface UpsertExerciseInput {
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
  gifUrl: string | null;
  instructions: string[];
  instructionsEs: string[];
  isCompound: boolean;
}

/**
 * Repository Pattern: desacopla Prisma de los casos de uso del módulo de ejercicios.
 */
export interface IExerciseRepository {
  search(query: ExerciseSearchQuery): Promise<PaginatedExercises>;
  findById(id: string): Promise<ExerciseEntity | null>;
  findByIds(ids: string[]): Promise<ExerciseEntity[]>;
  findAllActive(): Promise<ExerciseEntity[]>;
  getFilters(): Promise<ExerciseFilters>;
  upsertMany(exercises: UpsertExerciseInput[]): Promise<number>;
  updateInstructions(id: string, instructions: string[]): Promise<void>;
  getLastSuccessfulSync(): Promise<SyncLogEntry | null>;
  recordSyncLog(input: {
    provider: string;
    syncedCount: number;
    status: 'SUCCESS' | 'FAILED';
    errorMessage?: string | null;
    startedAt: Date;
    finishedAt: Date;
  }): Promise<SyncLogEntry>;
}
