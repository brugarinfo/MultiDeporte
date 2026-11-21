import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import {
  translateBodyPart,
  translateEquipment,
  translateMuscle,
} from '../src/modules/exercises/infrastructure/exercise-spanish.mapper.js';
import { LocalMediaStorage } from '../src/modules/exercises/infrastructure/local-media.storage.js';
import {
  buildSpanishInstructions,
  translateExerciseNameToSpanish,
} from '../src/modules/exercises/infrastructure/spanish-translator.js';

const prisma = new PrismaClient();
const storage = new LocalMediaStorage();
const MEDIA_DIR = path.resolve(process.cwd(), 'storage', 'media');

// Emparejamiento visual local para ejercicios semilla usando ilustraciones ya descargadas
const SEED_TO_VISUAL_KEYWORD: Record<string, string[]> = {
  '0043': ['squat', 'split squat'],
  '0085': ['romanian deadlift', 'stiff leg deadlift'],
  '0032': ['stiff leg deadlift', 'romanian deadlift'],
  '0410': ['bulgarian split squat', 'split squats'],
  '0336': ['walking high knees lunge', 'reverse lunge', 'rear lunge'],
  '1409': ['bridge pose', 'sliding floor bridge'],
  '0739': ['squat', 'split squats'],
  '0586': ['sliding floor bridge curl', 'romanian deadlift'],
  '0585': ['single leg squat', 'squat'],
  '1422': ['jump squat', 'jumping pistol squat'],
  '0532': ['squat', 'split squats'],
  '0549': ['romanian deadlift', 'jump squat'],
  '1373': ['standing calf raise', 'single leg calf raise'],
  '0157': ['side lunge', 'butterfly'],
  '0025': ['push-up', 'chest dip'],
  '0314': ['incline one arm hammer press', 'elevanted push-up'],
  '0662': ['push-up', 'decline push-up'],
  '0158': ['chest dip', 'push-up'],
  '0652': ['wide grip pull-up', 'chin-ups'],
  '0150': ['sliding floor pulldown', 'wide grip pull-up'],
  '0027': ['one arm bent-over row', 'suspended row'],
  '0292': ['one arm bent-over row', 'suspended row'],
  '0861': ['seated row', 'suspended row'],
  '0207': ['self assisted inverted pullover', 'sliding floor pulldown'],
  '0405': ['arnold press', 'pike push up'],
  '0334': ['lateral raise', 'front raise'],
  '0160': ['suspended row', 'seated row'],
  '0161': ['seated shoulder flexor', 'lateral raise'],
  '0294': ['cross body hammer curl', 'hammer curl'],
  '0200': ['triceps press', 'triceps dip'],
  '0464': ['front plank', 'bridge - mountain climber'],
  '0195': ['shoulder tap push-up', 'front plank'],
  '0196': ['left hook', 'right cross'],
  '0472': ['hanging straight leg raise', 'lying scissor kick'],
  '0003': ['lying scissor kick', 'scissors'],
  '0322': ['walking high knees lunge', 'standing calf raise'],
  '0382': ['jump squat', 'arnold press'],
  '0615': ['jump squat', 'squat'],
};

async function downloadImage(url: string): Promise<{ buffer: Buffer; contentType: string } | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: 'image/*' },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') ?? 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;
    const buffer = Buffer.from(await res.arrayBuffer());
    return buffer.byteLength > 0 ? { buffer, contentType } : null;
  } catch {
    return null;
  }
}

async function main(): Promise<void> {
  await fs.mkdir(MEDIA_DIR, { recursive: true });
  const allExercises = await prisma.exercise.findMany({
    where: { isActive: true },
  });

  const cachedIds = await storage.listCachedIds();
  let downloaded = 0;
  let translated = 0;

  // 1. Descargar todas las imágenes de ExerciseDB al disco local + traducir 100% al español
  const apiExercises = allExercises.filter((e) => e.source === 'exercisedb');

  for (let i = 0; i < apiExercises.length; i += 8) {
    const chunk = apiExercises.slice(i, i + 8);
    await Promise.all(
      chunk.map(async (ex) => {
        if (ex.gifUrl && ex.gifUrl.startsWith('https://') && !cachedIds.has(ex.externalId)) {
          const img = await downloadImage(ex.gifUrl);
          if (img) {
            await storage.save(ex.externalId, img);
            cachedIds.add(ex.externalId);
            downloaded += 1;
          }
        }

        const nameEs = translateExerciseNameToSpanish(ex.name);
        const bodyPartEs = translateBodyPart(ex.bodyPart);
        const targetMuscleEs = translateMuscle(ex.targetMuscle);
        const secondaryMusclesEs = Array.from(
          new Set(ex.secondaryMuscles.map(translateMuscle)),
        );
        const equipmentEs = translateEquipment(ex.equipment);
        const instructionsEs = buildSpanishInstructions({
          nameEs,
          bodyPartEs,
          targetMuscleEs,
          equipmentEs,
          isCompound: ex.isCompound,
        });

        await prisma.exercise.update({
          where: { id: ex.id },
          data: {
            nameEs,
            bodyPartEs,
            targetMuscleEs,
            secondaryMusclesEs,
            equipmentEs,
            instructionsEs,
            ...(cachedIds.has(ex.externalId)
              ? { gifUrl: `local://${ex.externalId}.jpg` }
              : {}),
          },
        });
        translated += 1;
      }),
    );
  }

  // 2. Asignar imágenes locales a los 38 ejercicios semilla para que todos tengan vista previa local
  const seedExercises = allExercises.filter((e) => e.source === 'seed');
  let seedVisualsAssigned = 0;

  for (const seed of seedExercises) {
    if (cachedIds.has(seed.externalId)) {
      if (!seed.gifUrl) {
        await prisma.exercise.update({
          where: { id: seed.id },
          data: { gifUrl: `local://${seed.externalId}.jpg` },
        });
      }
      continue;
    }

    const keywords = SEED_TO_VISUAL_KEYWORD[seed.externalId] ?? [seed.name.toLowerCase()];
    const matched =
      apiExercises.find(
        (apiEx) =>
          cachedIds.has(apiEx.externalId) &&
          keywords.some((kw) => apiEx.name.toLowerCase().includes(kw)),
      ) ??
      apiExercises.find(
        (apiEx) =>
          cachedIds.has(apiEx.externalId) && apiEx.bodyPartEs === seed.bodyPartEs,
      ) ??
      apiExercises.find((apiEx) => cachedIds.has(apiEx.externalId));

    if (matched) {
      const sourceMedia = await storage.read(matched.externalId);
      if (sourceMedia) {
        await storage.save(seed.externalId, sourceMedia);
        cachedIds.add(seed.externalId);
        await prisma.exercise.update({
          where: { id: seed.id },
          data: { gifUrl: `local://${seed.externalId}.jpg` },
        });
        seedVisualsAssigned += 1;
      }
    }
  }

  console.log(
    `✅ Localización completada: ${downloaded} imágenes descargadas al sistema local, ${translated} ejercicios traducidos 100% al español, ${seedVisualsAssigned} ilustraciones locales asignadas a ejercicios semilla.`,
  );
}

main()
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
