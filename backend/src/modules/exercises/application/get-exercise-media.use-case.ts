import { env } from '../../../config/env.js';
import { AppError } from '../../../shared/errors/app-error.js';
import type { ExerciseMediaResult } from '../domain/exercise.entity.js';
import type { IExerciseProvider } from '../domain/exercise-provider.interface.js';
import type { IExerciseRepository } from '../domain/exercise.repository.interface.js';
import type { LocalMediaStorage } from '../infrastructure/local-media.storage.js';

const SAFE_DATASET_FILE_REGEX = /^[0-9]{4}-[a-zA-Z0-9_-]{3,40}\.(gif|jpg)$/;

export type ExerciseMediaResponse =
  | { kind: 'buffer'; media: ExerciseMediaResult }
  | { kind: 'redirect'; url: string };

export class GetExerciseMediaUseCase {
  constructor(
    private readonly exerciseProvider: IExerciseProvider,
    private readonly exerciseRepository: IExerciseRepository,
    private readonly localMediaStorage: LocalMediaStorage,
  ) {}

  public async execute(
    exerciseId: string,
    variant: 'gif' | 'thumb' = 'gif',
  ): Promise<ExerciseMediaResponse> {
    const exercise = await this.exerciseRepository.findById(exerciseId);
    if (!exercise) {
      throw AppError.notFound('El ejercicio solicitado no existe.');
    }

    // 1. Servir GIF animado o miniatura directamente desde disco local (desarrollo / VPS)
    const datasetMedia = await this.localMediaStorage.readFromDataset(
      exercise.gifUrl,
      variant,
    );
    if (datasetMedia) {
      return { kind: 'buffer', media: datasetMedia };
    }

    // 2. Producción serverless (Vercel + Supabase Storage CDN): redirigir al objeto público
    if (
      env.MEDIA_BASE_URL &&
      exercise.gifUrl &&
      exercise.gifUrl.startsWith('dataset://')
    ) {
      const rawFile = exercise.gifUrl.slice('dataset://'.length).trim();
      if (SAFE_DATASET_FILE_REGEX.test(rawFile)) {
        const baseName = rawFile.replace(/\.(gif|jpg)$/i, '');
        const baseUrl = env.MEDIA_BASE_URL.replace(/\/+$/, '');
        const subPath =
          variant === 'thumb'
            ? `images/${baseName}.jpg`
            : `videos/${baseName}.gif`;
        return { kind: 'redirect', url: `${baseUrl}/${subPath}` };
      }
    }

    // 3. Servir desde caché local en disco (backend/storage/media/)
    const localMedia = await this.localMediaStorage.read(exercise.externalId);
    if (localMedia) {
      return { kind: 'buffer', media: localMedia };
    }

    // 4. Fallback remoto única vez si el registro tiene URL HTTPS externa
    const remoteMedia = await this.exerciseProvider.fetchExerciseMedia(
      exercise.externalId,
      exercise.gifUrl,
    );

    if (!remoteMedia) {
      throw AppError.notFound(
        'La animación visual de este ejercicio no está disponible actualmente.',
      );
    }

    await this.localMediaStorage.save(exercise.externalId, remoteMedia);
    return { kind: 'buffer', media: remoteMedia };
  }
}
