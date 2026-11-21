import { z } from 'zod';
import { env } from '../../../config/env.js';
import { AppError } from '../../../shared/errors/app-error.js';
import type {
  ExerciseMediaResult,
  ExternalExerciseDto,
} from '../domain/exercise.entity.js';
import type { IExerciseProvider } from '../domain/exercise-provider.interface.js';

// Formato ExerciseDB clásico (exercisedb.p.rapidapi.com)
const legacyExerciseDbItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  bodyPart: z.string().min(1),
  target: z.string().min(1),
  secondaryMuscles: z.array(z.string()).optional().default([]),
  equipment: z.string().min(1),
  gifUrl: z.string().url().optional().nullable(),
  instructions: z.array(z.string()).optional().default([]),
});

// Formato ExerciseDB AscendAPI (edb-with-videos-and-images-by-ascendapi.p.rapidapi.com)
const ascendExerciseItemSchema = z.object({
  exerciseId: z.string().min(1),
  name: z.string().min(1),
  imageUrl: z.string().url().optional().nullable(),
  bodyParts: z.array(z.string()).optional().default([]),
  equipments: z.array(z.string()).optional().default([]),
  targetMuscles: z.array(z.string()).optional().default([]),
  secondaryMuscles: z.array(z.string()).optional().default([]),
  instructions: z.array(z.string()).optional().default([]),
});

const ascendListResponseSchema = z.object({
  success: z.boolean(),
  meta: z
    .object({
      total: z.number().optional(),
      hasNextPage: z.boolean().optional(),
      nextCursor: z.string().nullable().optional(),
    })
    .optional(),
  data: z.array(ascendExerciseItemSchema),
});

const ascendDetailResponseSchema = z.object({
  success: z.boolean(),
  data: z.object({
    exerciseId: z.string(),
    imageUrl: z.string().url().optional().nullable(),
    instructions: z.array(z.string()).optional().default([]),
  }),
});

const ALLOWED_MEDIA_HOST_SUFFIXES = [
  'rapidapi.com',
  'exercisedb.dev',
  'exercisedb.io',
  'cloudfront.net',
  'githubusercontent.com',
];

const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MiB

function isAllowedHttpsMediaUrl(rawUrl: string, configuredHost: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;

    const host = parsed.hostname.toLowerCase();
    if (host === configuredHost.toLowerCase()) return true;

    return ALLOWED_MEDIA_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`),
    );
  } catch {
    return false;
  }
}

export class ExerciseDbAdapter implements IExerciseProvider {
  public readonly providerName = 'exercisedb';
  private readonly baseUrl: string;
  private readonly apiHost: string;
  private readonly apiKey: string;

  constructor() {
    this.baseUrl = env.EXERCISEDB_BASE_URL.replace(/\/+$/, '');
    this.apiHost = env.EXERCISEDB_API_HOST;
    this.apiKey = env.EXERCISEDB_API_KEY.trim();
  }

  public isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  private isAscendApi(): boolean {
    return this.apiHost.toLowerCase().includes('ascendapi');
  }

  private buildHeaders(accept = 'application/json'): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: accept,
    };

    if (this.apiKey) {
      headers['X-RapidAPI-Key'] = this.apiKey;
      headers['X-RapidAPI-Host'] = this.apiHost;
    }

    return headers;
  }

  public async fetchExercises(options: {
    limit: number;
    offset?: number;
  }): Promise<ExternalExerciseDto[]> {
    if (!this.isConfigured()) {
      throw AppError.badRequest(
        'La integración con ExerciseDB no está configurada. Define EXERCISEDB_API_KEY en el archivo .env del backend.',
      );
    }

    if (this.isAscendApi()) {
      return this.fetchFromAscendApi(options.limit);
    }

    return this.fetchFromLegacyApi(options.limit, options.offset ?? 0);
  }

  private async fetchFromAscendApi(totalLimit: number): Promise<ExternalExerciseDto[]> {
    const collected: ExternalExerciseDto[] = [];
    const pageSize = 25;
    let cursor: string | null = null;
    const maxPages = Math.min(8, Math.ceil(totalLimit / pageSize));

    for (let page = 0; page < maxPages && collected.length < totalLimit; page += 1) {
      const remaining = totalLimit - collected.length;
      const url = new URL(`${this.baseUrl}/api/v1/exercises`);
      url.searchParams.set('limit', String(Math.min(pageSize, remaining)));
      if (cursor) {
        url.searchParams.set('after', cursor);
      }

      const response = await this.performExternalFetch(url.toString());
      const rawJson: unknown = await response.json();
      const parsed = ascendListResponseSchema.safeParse(rawJson);

      if (!parsed.success || !parsed.data.success) {
        throw AppError.badGateway(
          'La respuesta de ExerciseDB (AscendAPI) no coincide con el formato esperado.',
        );
      }

      for (const item of parsed.data.data) {
        const primaryBodyPart = (item.bodyParts[0] ?? 'full body').trim().toLowerCase();
        const primaryTarget = (item.targetMuscles[0] ?? primaryBodyPart)
          .trim()
          .toLowerCase();
        const primaryEquipment = (item.equipments[0] ?? 'body weight')
          .trim()
          .toLowerCase();

        collected.push({
          externalId: item.exerciseId,
          name: item.name.trim(),
          bodyPart: primaryBodyPart,
          targetMuscle: primaryTarget,
          secondaryMuscles: item.secondaryMuscles
            .map((m) => m.trim().toLowerCase())
            .filter(Boolean),
          equipment: primaryEquipment,
          gifUrl:
            item.imageUrl && isAllowedHttpsMediaUrl(item.imageUrl, this.apiHost)
              ? item.imageUrl
              : null,
          instructions: item.instructions.map((step) => step.trim()).filter(Boolean),
        });
      }

      if (!parsed.data.meta?.hasNextPage || !parsed.data.meta.nextCursor) {
        break;
      }
      cursor = parsed.data.meta.nextCursor;
    }

    return collected;
  }

  private async fetchFromLegacyApi(
    limit: number,
    offset: number,
  ): Promise<ExternalExerciseDto[]> {
    const url = new URL(`${this.baseUrl}/exercises`);
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('offset', String(offset));

    const response = await this.performExternalFetch(url.toString());
    const rawJson: unknown = await response.json();
    const parsed = z.array(legacyExerciseDbItemSchema).safeParse(rawJson);

    if (!parsed.success) {
      throw AppError.badGateway(
        'La respuesta de ExerciseDB no coincide con el formato esperado.',
      );
    }

    return parsed.data.map((item) => ({
      externalId: item.id,
      name: item.name.trim(),
      bodyPart: item.bodyPart.trim().toLowerCase(),
      targetMuscle: item.target.trim().toLowerCase(),
      secondaryMuscles: item.secondaryMuscles.map((m) => m.trim().toLowerCase()),
      equipment: item.equipment.trim().toLowerCase(),
      gifUrl:
        item.gifUrl && isAllowedHttpsMediaUrl(item.gifUrl, this.apiHost)
          ? item.gifUrl
          : null,
      instructions: item.instructions.map((step) => step.trim()).filter(Boolean),
    }));
  }

  public async fetchExerciseDetail(
    externalId: string,
  ): Promise<{ instructions: string[]; gifUrl: string | null } | null> {
    if (!this.isConfigured() || !this.isAscendApi() || !externalId.startsWith('exr_')) {
      return null;
    }

    try {
      const url = `${this.baseUrl}/api/v1/exercises/${encodeURIComponent(externalId)}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: this.buildHeaders('application/json'),
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) return null;
      const rawJson: unknown = await response.json();
      const parsed = ascendDetailResponseSchema.safeParse(rawJson);
      if (!parsed.success || !parsed.data.success) return null;

      return {
        instructions: parsed.data.data.instructions
          .map((s) => s.trim())
          .filter(Boolean),
        gifUrl:
          parsed.data.data.imageUrl &&
          isAllowedHttpsMediaUrl(parsed.data.data.imageUrl, this.apiHost)
            ? parsed.data.data.imageUrl
            : null,
      };
    } catch {
      return null;
    }
  }

  public async fetchExerciseMedia(
    externalId: string,
    fallbackGifUrl: string | null,
  ): Promise<ExerciseMediaResult | null> {
    // 1. Priorizar URL de CDN validada (no consume cuota de RapidAPI)
    if (fallbackGifUrl && isAllowedHttpsMediaUrl(fallbackGifUrl, this.apiHost)) {
      const result = await this.downloadImageSafely(fallbackGifUrl, false);
      if (result) {
        return result;
      }
    }

    // 2. Para la API clásica de RapidAPI ExerciseDB, usar endpoint autenticado /image
    if (this.isConfigured() && !this.isAscendApi()) {
      const imageUrl = new URL(`${this.baseUrl}/image`);
      imageUrl.searchParams.set('exerciseId', externalId);
      imageUrl.searchParams.set('resolution', '180');

      const result = await this.downloadImageSafely(imageUrl.toString(), true);
      if (result) {
        return result;
      }
    }

    return null;
  }

  private async performExternalFetch(url: string): Promise<Response> {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: this.buildHeaders('application/json'),
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw AppError.badGateway(
        'No se pudo conectar con ExerciseDB. Verifica la conexión o el estado del servicio externo.',
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw AppError.badGateway(
        'ExerciseDB rechazó las credenciales o el plan configurado en el servidor.',
      );
    }

    if (response.status === 429) {
      throw AppError.tooManyRequests(
        'Se alcanzó el límite de consultas de ExerciseDB. Intenta sincronizar nuevamente más tarde.',
      );
    }

    if (!response.ok) {
      throw AppError.badGateway(
        `ExerciseDB respondió con un error inesperado (HTTP ${response.status}).`,
      );
    }

    return response;
  }

  private async downloadImageSafely(
    targetUrl: string,
    includeApiHeaders: boolean,
  ): Promise<ExerciseMediaResult | null> {
    try {
      const response = await fetch(targetUrl, {
        method: 'GET',
        headers: includeApiHeaders
          ? this.buildHeaders('image/gif,image/webp,image/jpeg,image/png,*/*')
          : { Accept: 'image/gif,image/webp,image/jpeg,image/png,*/*' },
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) return null;

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.startsWith('image/')) return null;

      const contentLength = Number(response.headers.get('content-length') ?? '0');
      if (contentLength > MAX_MEDIA_BYTES) return null;

      const arrayBuffer = await response.arrayBuffer();
      if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_MEDIA_BYTES) {
        return null;
      }

      return {
        buffer: Buffer.from(arrayBuffer),
        contentType,
      };
    } catch {
      return null;
    }
  }
}
