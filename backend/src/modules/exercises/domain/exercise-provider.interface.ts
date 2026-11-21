import type { ExerciseMediaResult, ExternalExerciseDto } from './exercise.entity.js';

/**
 * Adapter Pattern: desacopla el catálogo local de la API externa (ExerciseDB u otro proveedor).
 */
export interface IExerciseProvider {
  readonly providerName: string;
  isConfigured(): boolean;
  fetchExercises(options: { limit: number; offset?: number }): Promise<ExternalExerciseDto[]>;
  fetchExerciseDetail?(
    externalId: string,
  ): Promise<{ instructions: string[]; gifUrl: string | null } | null>;
  fetchExerciseMedia(
    externalId: string,
    fallbackGifUrl: string | null,
  ): Promise<ExerciseMediaResult | null>;
}
