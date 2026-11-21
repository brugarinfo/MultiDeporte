export interface ExerciseEntity {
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
  gifUrl: string | null;
  hasMedia: boolean;
  mediaUrl: string;
  instructions: string[];
  instructionsEs: string[];
  isCompound: boolean;
  isActive: boolean;
  lastSyncedAt: Date;
}

export interface ExternalExerciseDto {
  externalId: string;
  name: string;
  nameEs?: string;
  bodyPart: string;
  targetMuscle: string;
  secondaryMuscles: string[];
  equipment: string;
  gifUrl: string | null;
  instructions: string[];
  instructionsEs?: string[];
}

export interface ExerciseSearchQuery {
  search?: string;
  bodyPart?: string;
  targetMuscle?: string;
  equipment?: string;
  page: number;
  limit: number;
}

export interface PaginatedExercises {
  items: ExerciseEntity[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface FilterOption {
  value: string;
  label: string;
  count: number;
}

export interface ExerciseFilters {
  bodyParts: FilterOption[];
  targetMuscles: FilterOption[];
  equipments: FilterOption[];
}

export interface ExerciseMediaResult {
  buffer: Buffer;
  contentType: string;
}

export interface SyncLogEntry {
  id: string;
  provider: string;
  syncedCount: number;
  status: 'SUCCESS' | 'FAILED';
  errorMessage: string | null;
  startedAt: Date;
  finishedAt: Date;
}
