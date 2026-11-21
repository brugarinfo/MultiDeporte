import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import {
  detectIsCompound,
  translateBodyPart,
  translateEquipment,
  translateMuscle,
} from '../src/modules/exercises/infrastructure/exercise-spanish.mapper.js';
import {
  buildSpanishInstructions,
  translateExerciseNameToSpanish,
} from '../src/modules/exercises/infrastructure/spanish-translator.js';

interface DatasetExerciseRecord {
  id: string;
  name: string;
  body_part: string;
  equipment: string;
  target: string;
  secondary_muscles?: string[];
  media_id?: string;
  image?: string;
  instructions?: { en?: string; es?: string };
  instruction_steps?: { en?: string[]; es?: string[] };
}

const prisma = new PrismaClient();
const DATASET_DIR = path.resolve(process.cwd(), 'storage', 'exercises-dataset');
const JSON_PATH = path.join(DATASET_DIR, 'data', 'exercises.json');

async function main(): Promise<void> {
  const raw = await fs.readFile(JSON_PATH, 'utf8');
  const records = JSON.parse(raw) as DatasetExerciseRecord[];

  console.log(`📦 Importando ${records.length} ejercicios con GIFs locales e instrucciones en español...`);

  // Desactivar los registros antiguos de AscendAPI (con marca de agua) sin borrar historial
  await prisma.exercise.updateMany({
    where: {
      source: 'exercisedb',
      externalId: { startsWith: 'exr_' },
    },
    data: { isActive: false },
  });

  // Mantener los nombres en español artesanales de los ejercicios semilla si coinciden por ID
  const existingSeed = await prisma.exercise.findMany({
    where: { source: 'seed' },
    select: { externalId: true, nameEs: true },
  });
  const seedNameEsById = new Map(existingSeed.map((e) => [e.externalId, e.nameEs]));

  const batchSize = 100;
  let imported = 0;

  for (let i = 0; i < records.length; i += batchSize) {
    const batch = records.slice(i, i + batchSize);
    const now = new Date();

    await prisma.$transaction(
      batch.map((item) => {
        const bodyPart = item.body_part.trim().toLowerCase();
        const targetMuscle = item.target.trim().toLowerCase();
        const equipment = item.equipment.trim().toLowerCase();
        const secondaryMuscles = (item.secondary_muscles ?? []).map((m) =>
          m.trim().toLowerCase(),
        );

        const bodyPartEs = translateBodyPart(bodyPart);
        const targetMuscleEs = translateMuscle(targetMuscle);
        const secondaryMusclesEs = Array.from(
          new Set(secondaryMuscles.map(translateMuscle)),
        );
        const equipmentEs = translateEquipment(equipment);
        const isCompound = detectIsCompound(item.name, secondaryMuscles);

        const nameEs =
          seedNameEsById.get(item.id) ?? translateExerciseNameToSpanish(item.name);

        const instructionsEn = (item.instruction_steps?.en ?? [])
          .map((s) => s.trim())
          .filter(Boolean);

        const rawStepsEs = (item.instruction_steps?.es ?? [])
          .map((s) => s.trim())
          .filter(Boolean);

        const instructionsEs =
          rawStepsEs.length > 0
            ? rawStepsEs
            : buildSpanishInstructions({
                nameEs,
                bodyPartEs,
                targetMuscleEs,
                equipmentEs,
                isCompound,
              });

        const gifRef = item.media_id
          ? `dataset://${item.id}-${item.media_id}.gif`
          : null;

        return prisma.exercise.upsert({
          where: { externalId: item.id },
          create: {
            externalId: item.id,
            source: 'local-dataset',
            name: item.name.trim(),
            nameEs,
            bodyPart,
            bodyPartEs,
            targetMuscle,
            targetMuscleEs,
            secondaryMuscles,
            secondaryMusclesEs,
            equipment,
            equipmentEs,
            gifUrl: gifRef,
            instructions: instructionsEn,
            instructionsEs,
            isCompound,
            isActive: true,
            lastSyncedAt: now,
          },
          update: {
            source: 'local-dataset',
            name: item.name.trim(),
            nameEs,
            bodyPart,
            bodyPartEs,
            targetMuscle,
            targetMuscleEs,
            secondaryMuscles,
            secondaryMusclesEs,
            equipment,
            equipmentEs,
            gifUrl: gifRef,
            instructions: instructionsEn,
            instructionsEs,
            isCompound,
            isActive: true,
            lastSyncedAt: now,
          },
        });
      }),
    );

    imported += batch.length;
    if (imported % 400 === 0 || imported === records.length) {
      console.log(`   → ${imported}/${records.length} procesados...`);
    }
  }

  // Vincular cualquier ejercicio semilla restante que no haya estado en los IDs del dataset
  const activeCount = await prisma.exercise.count({ where: { isActive: true } });

  await prisma.exerciseSyncLog.create({
    data: {
      provider: 'local-dataset',
      syncedCount: imported,
      status: 'SUCCESS',
      startedAt: new Date(),
      finishedAt: new Date(),
    },
  });

  console.log(
    `✅ Dataset importado: ${imported} ejercicios con GIFs locales e instrucciones nativas en español (total activos en catálogo: ${activeCount}).`,
  );
}

main()
  .catch((error) => {
    console.error('❌ Error importando dataset local:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
