import type { Exercise, Prisma, PrismaClient } from '@prisma/client';
import type {
  ExerciseEntity,
  ExerciseFilters,
  ExerciseSearchQuery,
  PaginatedExercises,
  SyncLogEntry,
} from '../domain/exercise.entity.js';
import type {
  IExerciseRepository,
  UpsertExerciseInput,
} from '../domain/exercise.repository.interface.js';

function mapRecordToEntity(record: Exercise): ExerciseEntity {
  return {
    id: record.id,
    externalId: record.externalId,
    source: record.source,
    name: record.name,
    nameEs: record.nameEs,
    bodyPart: record.bodyPart,
    bodyPartEs: record.bodyPartEs,
    targetMuscle: record.targetMuscle,
    targetMuscleEs: record.targetMuscleEs,
    secondaryMuscles: record.secondaryMuscles,
    secondaryMusclesEs: record.secondaryMusclesEs,
    equipment: record.equipment,
    equipmentEs: record.equipmentEs,
    gifUrl: record.gifUrl,
    hasMedia: Boolean(record.gifUrl),
    mediaUrl: `/api/v1/exercises/${record.id}/media`,
    instructions: record.instructions,
    instructionsEs: record.instructionsEs,
    isCompound: record.isCompound,
    isActive: record.isActive,
    lastSyncedAt: record.lastSyncedAt,
  };
}

export class PrismaExerciseRepository implements IExerciseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async search(query: ExerciseSearchQuery): Promise<PaginatedExercises> {
    const where: Prisma.ExerciseWhereInput = {
      isActive: true,
    };

    const andConditions: Prisma.ExerciseWhereInput[] = [];

    if (query.bodyPart) {
      const val = query.bodyPart.trim();
      andConditions.push({
        OR: [
          { bodyPart: { equals: val, mode: 'insensitive' } },
          { bodyPartEs: { equals: val, mode: 'insensitive' } },
        ],
      });
    }

    if (query.targetMuscle) {
      const val = query.targetMuscle.trim();
      andConditions.push({
        OR: [
          { targetMuscle: { equals: val, mode: 'insensitive' } },
          { targetMuscleEs: { equals: val, mode: 'insensitive' } },
        ],
      });
    }

    if (query.equipment) {
      const val = query.equipment.trim();
      andConditions.push({
        OR: [
          { equipment: { equals: val, mode: 'insensitive' } },
          { equipmentEs: { equals: val, mode: 'insensitive' } },
        ],
      });
    }

    if (query.search) {
      const term = query.search.trim();
      andConditions.push({
        OR: [
          { nameEs: { contains: term, mode: 'insensitive' } },
          { name: { contains: term, mode: 'insensitive' } },
          { targetMuscleEs: { contains: term, mode: 'insensitive' } },
          { bodyPartEs: { contains: term, mode: 'insensitive' } },
          { equipmentEs: { contains: term, mode: 'insensitive' } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    const skip = (query.page - 1) * query.limit;

    const [total, records] = await this.prisma.$transaction([
      this.prisma.exercise.count({ where }),
      this.prisma.exercise.findMany({
        where,
        orderBy: [{ isCompound: 'desc' }, { nameEs: 'asc' }],
        skip,
        take: query.limit,
      }),
    ]);

    return {
      items: records.map(mapRecordToEntity),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  public async findById(id: string): Promise<ExerciseEntity | null> {
    const record = await this.prisma.exercise.findFirst({
      where: { id, isActive: true },
    });
    return record ? mapRecordToEntity(record) : null;
  }

  public async findByIds(ids: string[]): Promise<ExerciseEntity[]> {
    if (ids.length === 0) return [];
    const records = await this.prisma.exercise.findMany({
      where: { id: { in: ids }, isActive: true },
    });
    return records.map(mapRecordToEntity);
  }

  public async findAllActive(): Promise<ExerciseEntity[]> {
    const records = await this.prisma.exercise.findMany({
      where: { isActive: true },
      orderBy: [{ isCompound: 'desc' }, { nameEs: 'asc' }],
    });
    return records.map(mapRecordToEntity);
  }

  public async getFilters(): Promise<ExerciseFilters> {
    const [bodyPartGroups, muscleGroups, equipmentGroups] = await Promise.all([
      this.prisma.exercise.groupBy({
        by: ['bodyPartEs'],
        where: { isActive: true },
        _count: { _all: true },
        orderBy: { bodyPartEs: 'asc' },
      }),
      this.prisma.exercise.groupBy({
        by: ['targetMuscleEs'],
        where: { isActive: true },
        _count: { _all: true },
        orderBy: { targetMuscleEs: 'asc' },
      }),
      this.prisma.exercise.groupBy({
        by: ['equipmentEs'],
        where: { isActive: true },
        _count: { _all: true },
        orderBy: { equipmentEs: 'asc' },
      }),
    ]);

    return {
      bodyParts: bodyPartGroups.map((g) => ({
        value: g.bodyPartEs,
        label: g.bodyPartEs,
        count: g._count._all,
      })),
      targetMuscles: muscleGroups.map((g) => ({
        value: g.targetMuscleEs,
        label: g.targetMuscleEs,
        count: g._count._all,
      })),
      equipments: equipmentGroups.map((g) => ({
        value: g.equipmentEs,
        label: g.equipmentEs,
        count: g._count._all,
      })),
    };
  }

  public async upsertMany(exercises: UpsertExerciseInput[]): Promise<number> {
    if (exercises.length === 0) return 0;

    const batchSize = 50;
    let processed = 0;

    for (let i = 0; i < exercises.length; i += batchSize) {
      const batch = exercises.slice(i, i + batchSize);
      const now = new Date();

      await this.prisma.$transaction(
        batch.map((item) =>
          this.prisma.exercise.upsert({
            where: { externalId: item.externalId },
            create: {
              externalId: item.externalId,
              source: item.source,
              name: item.name,
              nameEs: item.nameEs,
              bodyPart: item.bodyPart,
              bodyPartEs: item.bodyPartEs,
              targetMuscle: item.targetMuscle,
              targetMuscleEs: item.targetMuscleEs,
              secondaryMuscles: item.secondaryMuscles,
              secondaryMusclesEs: item.secondaryMusclesEs,
              equipment: item.equipment,
              equipmentEs: item.equipmentEs,
              gifUrl: item.gifUrl,
              instructions: item.instructions,
              instructionsEs: item.instructionsEs,
              isCompound: item.isCompound,
              isActive: true,
              lastSyncedAt: now,
            },
            update: {
              source: item.source,
              name: item.name,
              bodyPart: item.bodyPart,
              bodyPartEs: item.bodyPartEs,
              targetMuscle: item.targetMuscle,
              targetMuscleEs: item.targetMuscleEs,
              secondaryMuscles: item.secondaryMuscles,
              secondaryMusclesEs: item.secondaryMusclesEs,
              equipment: item.equipment,
              equipmentEs: item.equipmentEs,
              gifUrl: item.gifUrl ?? undefined,
              instructions: item.instructions,
              isCompound: item.isCompound,
              isActive: true,
              lastSyncedAt: now,
            },
          }),
        ),
      );

      processed += batch.length;
    }

    return processed;
  }

  public async updateInstructions(
    id: string,
    instructions: string[],
  ): Promise<void> {
    await this.prisma.exercise.update({
      where: { id },
      data: {
        instructions,
        instructionsEs: instructions,
      },
    });
  }

  public async getLastSuccessfulSync(): Promise<SyncLogEntry | null> {
    const record = await this.prisma.exerciseSyncLog.findFirst({
      where: { status: 'SUCCESS' },
      orderBy: { finishedAt: 'desc' },
    });

    if (!record) return null;

    return {
      id: record.id,
      provider: record.provider,
      syncedCount: record.syncedCount,
      status: record.status === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
      errorMessage: record.errorMessage,
      startedAt: record.startedAt,
      finishedAt: record.finishedAt,
    };
  }

  public async recordSyncLog(input: {
    provider: string;
    syncedCount: number;
    status: 'SUCCESS' | 'FAILED';
    errorMessage?: string | null;
    startedAt: Date;
    finishedAt: Date;
  }): Promise<SyncLogEntry> {
    const record = await this.prisma.exerciseSyncLog.create({
      data: {
        provider: input.provider,
        syncedCount: input.syncedCount,
        status: input.status,
        errorMessage: input.errorMessage ?? null,
        startedAt: input.startedAt,
        finishedAt: input.finishedAt,
      },
    });

    return {
      id: record.id,
      provider: record.provider,
      syncedCount: record.syncedCount,
      status: record.status === 'SUCCESS' ? 'SUCCESS' : 'FAILED',
      errorMessage: record.errorMessage,
      startedAt: record.startedAt,
      finishedAt: record.finishedAt,
    };
  }
}
