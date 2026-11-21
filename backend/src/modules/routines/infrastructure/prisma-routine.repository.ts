import type { Prisma, PrismaClient } from '@prisma/client';
import type {
  CreateRoutineInput,
  RoutineEntity,
  UpdateRoutineInput,
} from '../domain/routine.entity.js';
import type { IRoutineRepository } from '../domain/routine.repository.interface.js';

const routineInclude = {
  exercises: {
    orderBy: { orderIndex: 'asc' as const },
    include: {
      exercise: {
        select: {
          id: true,
          name: true,
          nameEs: true,
          bodyPart: true,
          bodyPartEs: true,
          targetMuscle: true,
          targetMuscleEs: true,
          equipment: true,
          equipmentEs: true,
          isCompound: true,
        },
      },
    },
  },
} satisfies Prisma.RoutineInclude;

type RoutineWithRelations = Prisma.RoutineGetPayload<{
  include: typeof routineInclude;
}>;

function mapRoutine(record: RoutineWithRelations): RoutineEntity {
  return {
    id: record.id,
    userId: record.userId,
    name: record.name,
    description: record.description,
    splitGroupId: record.splitGroupId,
    splitName: record.splitName,
    dayNumber: record.dayNumber,
    source: record.source,
    sportContext: record.sportContext,
    estimatedMinutes: record.estimatedMinutes,
    isArchived: record.isArchived,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    exercises: record.exercises.map((item) => ({
      id: item.id,
      routineId: item.routineId,
      exerciseId: item.exerciseId,
      orderIndex: item.orderIndex,
      targetSets: item.targetSets,
      minReps: item.minReps,
      maxReps: item.maxReps,
      restSeconds: item.restSeconds,
      notes: item.notes,
      exercise: {
        ...item.exercise,
        mediaUrl: `/api/v1/exercises/${item.exercise.id}/media`,
      },
    })),
  };
}

export class PrismaRoutineRepository implements IRoutineRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async findAllByUserId(
    userId: string,
    includeArchived = false,
  ): Promise<RoutineEntity[]> {
    const records = await this.prisma.routine.findMany({
      where: {
        userId,
        ...(includeArchived ? {} : { isArchived: false }),
      },
      include: routineInclude,
      orderBy: [{ createdAt: 'desc' }, { dayNumber: 'asc' }],
    });

    return records.map(mapRoutine);
  }

  public async findByIdAndUserId(
    id: string,
    userId: string,
  ): Promise<RoutineEntity | null> {
    const record = await this.prisma.routine.findFirst({
      where: { id, userId },
      include: routineInclude,
    });
    return record ? mapRoutine(record) : null;
  }

  public async create(
    userId: string,
    input: CreateRoutineInput,
  ): Promise<RoutineEntity> {
    const record = await this.prisma.routine.create({
      data: {
        userId,
        name: input.name,
        description: input.description ?? null,
        splitGroupId: input.splitGroupId ?? null,
        splitName: input.splitName ?? null,
        dayNumber: input.dayNumber ?? null,
        source: input.source ?? 'CUSTOM',
        sportContext: input.sportContext ?? null,
        estimatedMinutes: input.estimatedMinutes ?? null,
        exercises: {
          create: input.exercises.map((ex, idx) => ({
            exerciseId: ex.exerciseId,
            orderIndex: idx,
            targetSets: ex.targetSets,
            minReps: ex.minReps,
            maxReps: ex.maxReps,
            restSeconds: ex.restSeconds,
            notes: ex.notes ?? null,
          })),
        },
      },
      include: routineInclude,
    });

    return mapRoutine(record);
  }

  public async createMany(
    userId: string,
    inputs: CreateRoutineInput[],
  ): Promise<RoutineEntity[]> {
    const records = await this.prisma.$transaction(
      inputs.map((input) =>
        this.prisma.routine.create({
          data: {
            userId,
            name: input.name,
            description: input.description ?? null,
            splitGroupId: input.splitGroupId ?? null,
            splitName: input.splitName ?? null,
            dayNumber: input.dayNumber ?? null,
            source: input.source ?? 'GENERATED',
            sportContext: input.sportContext ?? null,
            estimatedMinutes: input.estimatedMinutes ?? null,
            exercises: {
              create: input.exercises.map((ex, idx) => ({
                exerciseId: ex.exerciseId,
                orderIndex: idx,
                targetSets: ex.targetSets,
                minReps: ex.minReps,
                maxReps: ex.maxReps,
                restSeconds: ex.restSeconds,
                notes: ex.notes ?? null,
              })),
            },
          },
          include: routineInclude,
        }),
      ),
    );

    return records.map(mapRoutine);
  }

  public async updateByIdAndUserId(
    id: string,
    userId: string,
    input: UpdateRoutineInput,
  ): Promise<RoutineEntity | null> {
    return this.prisma.$transaction(async (tx) => {
      // Verificación estricta de pertenencia (anti-IDOR)
      const existing = await tx.routine.findFirst({
        where: { id, userId },
        select: { id: true },
      });

      if (!existing) {
        return null;
      }

      if (input.exercises !== undefined) {
        await tx.routineExercise.deleteMany({
          where: { routineId: id },
        });
      }

      const updated = await tx.routine.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
          ...(input.dayNumber !== undefined ? { dayNumber: input.dayNumber } : {}),
          ...(input.estimatedMinutes !== undefined
            ? { estimatedMinutes: input.estimatedMinutes }
            : {}),
          ...(input.isArchived !== undefined
            ? { isArchived: input.isArchived }
            : {}),
          ...(input.exercises !== undefined
            ? {
                exercises: {
                  create: input.exercises.map((ex, idx) => ({
                    exerciseId: ex.exerciseId,
                    orderIndex: idx,
                    targetSets: ex.targetSets,
                    minReps: ex.minReps,
                    maxReps: ex.maxReps,
                    restSeconds: ex.restSeconds,
                    notes: ex.notes ?? null,
                  })),
                },
              }
            : {}),
        },
        include: routineInclude,
      });

      return mapRoutine(updated);
    });
  }

  public async deleteByIdAndUserId(id: string, userId: string): Promise<boolean> {
    const deleted = await this.prisma.routine.deleteMany({
      where: { id, userId },
    });
    return deleted.count > 0;
  }
}
