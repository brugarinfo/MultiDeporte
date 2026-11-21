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

  // Verificar cuáles externalId ya existen para acelerar cargas iniciales masivas con createMany
  const existingRows = await prisma.exercise.findMany({
    select: { externalId: true },
  });
  const existingIds = new Set(existingRows.map((r) => r.externalId));

  const now = new Date();
  const toCreate: Array<{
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
    isActive: boolean;
    lastSyncedAt: Date;
  }> = [];

  const toUpdate: typeof toCreate = [];

  for (const item of records) {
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

    const payload = {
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
    };

    if (existingIds.has(item.id)) {
      toUpdate.push(payload);
    } else {
      toCreate.push(payload);
    }
  }

  let imported = 0;

  // Inserción masiva ultra rápida en lotes de 300 para registros nuevos
  for (let i = 0; i < toCreate.length; i += 300) {
    const chunk = toCreate.slice(i, i + 300);
    await prisma.exercise.createMany({
      data: chunk,
      skipDuplicates: true,
    });
    imported += chunk.length;
    console.log(`   → Insertados ${imported}/${toCreate.length} nuevos...`);
  }

  // Actualización en lotes pequeños solo para registros existentes que lo requieran
  const skipUpdates = process.env['SKIP_EXISTING_UPDATES'] === 'true';
  if (!skipUpdates && toUpdate.length > 0) {
    const batchSize = 50;
    let updated = 0;
    for (let i = 0; i < toUpdate.length; i += batchSize) {
      const batch = toUpdate.slice(i, i + batchSize);
      await prisma.$transaction(
        batch.map((payload) =>
          prisma.exercise.update({
            where: { externalId: payload.externalId },
            data: payload,
          }),
        ),
      );
      updated += batch.length;
      if (updated % 200 === 0 || updated === toUpdate.length) {
        console.log(`   → Actualizados ${updated}/${toUpdate.length} existentes...`);
      }
    }
    imported += updated;
  } else {
    imported += toUpdate.length;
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
