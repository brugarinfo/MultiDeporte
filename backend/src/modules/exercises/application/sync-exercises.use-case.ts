import { env } from '../../../config/env.js';
import { AppError } from '../../../shared/errors/app-error.js';
import type { IExerciseProvider } from '../domain/exercise-provider.interface.js';
import type { IExerciseRepository } from '../domain/exercise.repository.interface.js';
import {
  detectIsCompound,
  translateBodyPart,
  translateEquipment,
  translateMuscle,
} from '../infrastructure/exercise-spanish.mapper.js';
import type { LocalMediaStorage } from '../infrastructure/local-media.storage.js';
import {
  buildSpanishInstructions,
  translateExerciseNameToSpanish,
} from '../infrastructure/spanish-translator.js';

export interface SyncExercisesResult {
  provider: string;
  syncedCount: number;
  cachedMediaCount: number;
  syncedAt: Date;
}

export class SyncExercisesUseCase {
  constructor(
    private readonly exerciseProvider: IExerciseProvider,
    private readonly exerciseRepository: IExerciseRepository,
    private readonly localMediaStorage: LocalMediaStorage,
  ) {}

  public async execute(options?: {
    limit?: number;
    offset?: number;
    force?: boolean;
  }): Promise<SyncExercisesResult> {
    const cooldownMs = env.EXERCISEDB_SYNC_COOLDOWN_MINUTES * 60 * 1000;
    const lastSync = await this.exerciseRepository.getLastSuccessfulSync();

    if (!options?.force && lastSync) {
      const elapsedMs = Date.now() - lastSync.finishedAt.getTime();
      if (elapsedMs < cooldownMs) {
        const remainingMin = Math.ceil((cooldownMs - elapsedMs) / 60_000);
        throw AppError.tooManyRequests(
          `El catálogo ya fue sincronizado recientemente. Podrás volver a sincronizar en ${remainingMin} min.`,
        );
      }
    }

    const startedAt = new Date();
    const limit = options?.limit ?? env.EXERCISEDB_SYNC_LIMIT;
    const offset = options?.offset ?? 0;

    try {
      const externalExercises = await this.exerciseProvider.fetchExercises({
        limit,
        offset,
      });

      const normalized = externalExercises.map((item) => {
        const bodyPartEs = translateBodyPart(item.bodyPart);
        const targetMuscleEs = translateMuscle(item.targetMuscle);
        const equipmentEs = translateEquipment(item.equipment);
        const isCompound = detectIsCompound(item.name, item.secondaryMuscles);
        const nameEs = item.nameEs ?? translateExerciseNameToSpanish(item.name);
        const instructionsEs =
          item.instructionsEs && item.instructionsEs.length > 0
            ? item.instructionsEs
            : buildSpanishInstructions({
                nameEs,
                bodyPartEs,
                targetMuscleEs,
                equipmentEs,
                isCompound,
              });

        return {
          externalId: item.externalId,
          source: this.exerciseProvider.providerName,
          name: item.name,
          nameEs,
          bodyPart: item.bodyPart,
          bodyPartEs,
          targetMuscle: item.targetMuscle,
          targetMuscleEs,
          secondaryMuscles: item.secondaryMuscles,
          secondaryMusclesEs: item.secondaryMuscles.map(translateMuscle),
          equipment: item.equipment,
          equipmentEs,
          gifUrl: item.gifUrl,
          instructions: item.instructions,
          instructionsEs,
          isCompound,
        };
      });

      const syncedCount = await this.exerciseRepository.upsertMany(normalized);

      // Descargar y guardar imágenes en disco local para uso 100% interno sin depender de la API
      const existingCached = await this.localMediaStorage.listCachedIds();
      let cachedMediaCount = 0;

      const toDownload = normalized.filter(
        (item) => item.gifUrl && !existingCached.has(item.externalId),
      );

      for (let i = 0; i < toDownload.length; i += 8) {
        const chunk = toDownload.slice(i, i + 8);
        await Promise.all(
          chunk.map(async (item) => {
            const media = await this.exerciseProvider.fetchExerciseMedia(
              item.externalId,
              item.gifUrl,
            );
            if (media) {
              await this.localMediaStorage.save(item.externalId, media);
              cachedMediaCount += 1;
            }
          }),
        );
      }

      const finishedAt = new Date();

      await this.exerciseRepository.recordSyncLog({
        provider: this.exerciseProvider.providerName,
        syncedCount,
        status: 'SUCCESS',
        startedAt,
        finishedAt,
      });

      return {
        provider: this.exerciseProvider.providerName,
        syncedCount,
        cachedMediaCount,
        syncedAt: finishedAt,
      };
    } catch (error) {
      const finishedAt = new Date();
      const message =
        error instanceof Error
          ? error.message
          : 'Error desconocido durante la sincronización';

      await this.exerciseRepository.recordSyncLog({
        provider: this.exerciseProvider.providerName,
        syncedCount: 0,
        status: 'FAILED',
        errorMessage: message,
        startedAt,
        finishedAt,
      });

      throw error;
    }
  }
}
