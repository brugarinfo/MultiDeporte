import fs from 'node:fs/promises';
import path from 'node:path';
import type { ExerciseMediaResult } from '../domain/exercise.entity.js';

const STORAGE_DIR = path.resolve(process.cwd(), 'storage', 'media');
const DATASET_DIR = path.resolve(process.cwd(), 'storage', 'exercises-dataset');

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,80}$/;
const SAFE_DATASET_FILE_REGEX = /^[0-9]{4}-[a-zA-Z0-9_-]{3,40}\.(gif|jpg)$/;

const EXT_BY_CONTENT_TYPE: Record<string, string> = {
  'image/gif': '.gif',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  '.gif': 'image/gif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function sanitizeExternalId(externalId: string): string | null {
  const trimmed = externalId.trim();
  if (!SAFE_ID_REGEX.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export class LocalMediaStorage {
  private dirReady = false;

  private async ensureDir(): Promise<void> {
    if (this.dirReady) return;
    await fs.mkdir(STORAGE_DIR, { recursive: true });
    this.dirReady = true;
  }

  /**
   * Lee el GIF animado o la miniatura JPG directamente desde el dataset local
   * (backend/storage/exercises-dataset/videos/ o images/) con validación estricta anti path-traversal.
   */
  public async readFromDataset(
    datasetRef: string | null,
    variant: 'gif' | 'thumb' = 'gif',
  ): Promise<ExerciseMediaResult | null> {
    if (!datasetRef || !datasetRef.startsWith('dataset://')) {
      return null;
    }

    const rawFile = datasetRef.slice('dataset://'.length).trim();
    if (!SAFE_DATASET_FILE_REGEX.test(rawFile)) {
      return null;
    }

    const baseName = rawFile.replace(/\.(gif|jpg)$/i, '');
    const candidates: Array<{ relDir: string; file: string; ct: string }> =
      variant === 'thumb'
        ? [
            { relDir: 'images', file: `${baseName}.jpg`, ct: 'image/jpeg' },
            { relDir: 'videos', file: `${baseName}.gif`, ct: 'image/gif' },
          ]
        : [
            { relDir: 'videos', file: `${baseName}.gif`, ct: 'image/gif' },
            { relDir: 'images', file: `${baseName}.jpg`, ct: 'image/jpeg' },
          ];

    for (const candidate of candidates) {
      const fullPath = path.resolve(DATASET_DIR, candidate.relDir, candidate.file);
      if (!fullPath.startsWith(DATASET_DIR + path.sep)) {
        continue;
      }
      try {
        const buffer = await fs.readFile(fullPath);
        if (buffer.byteLength > 0) {
          return { buffer, contentType: candidate.ct };
        }
      } catch {
        // Probar siguiente variante
      }
    }

    return null;
  }

  public async read(externalId: string): Promise<ExerciseMediaResult | null> {
    const safeId = sanitizeExternalId(externalId);
    if (!safeId) return null;

    await this.ensureDir();

    for (const [ext, contentType] of Object.entries(CONTENT_TYPE_BY_EXT)) {
      const fullPath = path.join(STORAGE_DIR, `${safeId}${ext}`);
      try {
        const buffer = await fs.readFile(fullPath);
        if (buffer.byteLength > 0) {
          return { buffer, contentType };
        }
      } catch {
        // Archivo no encontrado con esta extensión
      }
    }

    return null;
  }

  public async save(
    externalId: string,
    media: ExerciseMediaResult,
  ): Promise<string | null> {
    const safeId = sanitizeExternalId(externalId);
    if (!safeId) return null;

    await this.ensureDir();

    const normalizedCt = media.contentType.split(';')[0]?.trim().toLowerCase() ?? '';
    const ext = EXT_BY_CONTENT_TYPE[normalizedCt] ?? '.jpg';
    const fileName = `${safeId}${ext}`;
    const fullPath = path.join(STORAGE_DIR, fileName);

    await fs.writeFile(fullPath, media.buffer);
    return fileName;
  }

  public async listCachedIds(): Promise<Set<string>> {
    await this.ensureDir();
    try {
      const files = await fs.readdir(STORAGE_DIR);
      const ids = new Set<string>();
      for (const file of files) {
        const ext = path.extname(file).toLowerCase();
        if (CONTENT_TYPE_BY_EXT[ext]) {
          ids.add(path.basename(file, ext));
        }
      }
      return ids;
    } catch {
      return new Set<string>();
    }
  }
}
