import type {
  PersonalRecordType,
  Prisma,
  PrismaClient,
  SetType,
  WeightUnit,
  WorkoutStatus,
} from '@prisma/client';
import { round2 } from '../domain/epley.calculator.js';
import type {
  ExerciseLastPerformance,
  LogSetResult,
  PaginatedWorkoutHistory,
  WorkoutSessionEntity,
  WorkoutSetEntity,
} from '../domain/workout.entity.js';
import type { IWorkoutRepository } from '../domain/workout.repository.interface.js';

const setInclude = {
  exercise: {
    select: {
      id: true,
      name: true,
      nameEs: true,
      bodyPartEs: true,
      targetMuscleEs: true,
      equipmentEs: true,
    },
  },
} satisfies Prisma.WorkoutSetInclude;

const sessionInclude = {
  sets: {
    orderBy: [{ completedAt: 'asc' as const }, { setNumber: 'asc' as const }],
    include: setInclude,
  },
  routine: {
    include: {
      exercises: {
        orderBy: { orderIndex: 'asc' as const },
        include: {
          exercise: {
            select: {
              id: true,
              name: true,
              nameEs: true,
              bodyPartEs: true,
              targetMuscleEs: true,
              equipmentEs: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.WorkoutSessionInclude;

type SetWithExercise = Prisma.WorkoutSetGetPayload<{ include: typeof setInclude }>;
type SessionWithRelations = Prisma.WorkoutSessionGetPayload<{
  include: typeof sessionInclude;
}>;

function mapSet(record: SetWithExercise): WorkoutSetEntity {
  return {
    id: record.id,
    sessionId: record.sessionId,
    userId: record.userId,
    exerciseId: record.exerciseId,
    setNumber: record.setNumber,
    setType: record.setType,
    inputWeight: Number(record.inputWeight),
    inputUnit: record.inputUnit,
    weightKg: Number(record.weightKg),
    reps: record.reps,
    volumeKg: Number(record.volumeKg),
    estimated1RmKg: Number(record.estimated1RmKg),
    isPersonalRecord: record.isPersonalRecord,
    notes: record.notes,
    completedAt: record.completedAt,
    exercise: {
      ...record.exercise,
      mediaUrl: `/api/v1/exercises/${record.exercise.id}/media`,
    },
  };
}

function mapSession(record: SessionWithRelations): WorkoutSessionEntity {
  return {
    id: record.id,
    userId: record.userId,
    routineId: record.routineId,
    title: record.title,
    status: record.status,
    startedAt: record.startedAt,
    completedAt: record.completedAt,
    durationSeconds: record.durationSeconds,
    totalVolumeKg: Number(record.totalVolumeKg),
    notes: record.notes,
    sets: record.sets.map(mapSet),
    ...(record.routine
      ? {
          routineExercises: record.routine.exercises.map((item) => ({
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
        }
      : {}),
  };
}

export class PrismaWorkoutRepository implements IWorkoutRepository {
  constructor(private readonly prisma: PrismaClient) {}

  private async recalculatePersonalRecords(
    tx: Prisma.TransactionClient,
    userId: string,
    exerciseIds: string[],
  ): Promise<void> {
    const uniqueIds = Array.from(new Set(exerciseIds));

    for (const exerciseId of uniqueIds) {
      const remainingSets = await tx.workoutSet.findMany({
        where: {
          userId,
          exerciseId,
          setType: { not: 'WARMUP' },
          weightKg: { gt: 0 },
          session: { status: { in: ['COMPLETED', 'IN_PROGRESS'] } },
        },
        select: {
          id: true,
          weightKg: true,
          estimated1RmKg: true,
          volumeKg: true,
          reps: true,
          completedAt: true,
        },
      });

      await tx.personalRecord.deleteMany({
        where: { userId, exerciseId },
      });

      if (remainingSets.length === 0) continue;

      let bestWeight = remainingSets[0]!;
      let best1Rm = remainingSets[0]!;
      let bestVol = remainingSets[0]!;

      for (const s of remainingSets) {
        if (Number(s.weightKg) > Number(bestWeight.weightKg)) bestWeight = s;
        if (Number(s.estimated1RmKg) > Number(best1Rm.estimated1RmKg)) {
          best1Rm = s;
        }
        if (Number(s.volumeKg) > Number(bestVol.volumeKg)) bestVol = s;
      }

      await tx.personalRecord.createMany({
        data: [
          {
            userId,
            exerciseId,
            recordType: 'MAX_WEIGHT',
            valueKg: bestWeight.weightKg,
            reps: bestWeight.reps,
            workoutSetId: bestWeight.id,
            achievedAt: bestWeight.completedAt,
          },
          {
            userId,
            exerciseId,
            recordType: 'ESTIMATED_1RM',
            valueKg: best1Rm.estimated1RmKg,
            reps: best1Rm.reps,
            workoutSetId: best1Rm.id,
            achievedAt: best1Rm.completedAt,
          },
          {
            userId,
            exerciseId,
            recordType: 'MAX_SET_VOLUME',
            valueKg: bestVol.volumeKg,
            reps: bestVol.reps,
            workoutSetId: bestVol.id,
            achievedAt: bestVol.completedAt,
          },
        ],
      });
    }
  }

  public async findActiveSessionByUserId(
    userId: string,
  ): Promise<WorkoutSessionEntity | null> {
    const record = await this.prisma.workoutSession.findFirst({
      where: { userId, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
      include: sessionInclude,
    });
    return record ? mapSession(record) : null;
  }

  public async findByIdAndUserId(
    sessionId: string,
    userId: string,
  ): Promise<WorkoutSessionEntity | null> {
    const record = await this.prisma.workoutSession.findFirst({
      where: { id: sessionId, userId },
      include: sessionInclude,
    });
    return record ? mapSession(record) : null;
  }

  public async createSession(input: {
    userId: string;
    routineId?: string | null;
    title: string;
    notes?: string | null;
  }): Promise<WorkoutSessionEntity> {
    const record = await this.prisma.workoutSession.create({
      data: {
        userId: input.userId,
        routineId: input.routineId ?? null,
        title: input.title,
        notes: input.notes ?? null,
        status: 'IN_PROGRESS',
      },
      include: sessionInclude,
    });
    return mapSession(record);
  }

  public async logSetWithPrDetection(input: {
    sessionId: string;
    userId: string;
    exerciseId: string;
    setNumber?: number;
    setType: SetType;
    inputWeight: number;
    inputUnit: WeightUnit;
    weightKg: number;
    reps: number;
    volumeKg: number;
    estimated1RmKg: number;
    notes?: string | null;
  }): Promise<LogSetResult | null> {
    return this.prisma.$transaction(async (tx) => {
      // Verificación estricta anti-IDOR y estado de la sesión
      const session = await tx.workoutSession.findFirst({
        where: {
          id: input.sessionId,
          userId: input.userId,
          status: 'IN_PROGRESS',
        },
        select: { id: true },
      });

      if (!session) return null;

      let setNumber = input.setNumber;
      if (!setNumber) {
        const lastSet = await tx.workoutSet.findFirst({
          where: {
            sessionId: input.sessionId,
            userId: input.userId,
            exerciseId: input.exerciseId,
          },
          orderBy: { setNumber: 'desc' },
          select: { setNumber: true },
        });
        setNumber = (lastSet?.setNumber ?? 0) + 1;
      }

      // Detección automática de récords personales (solo series efectivas con carga > 0)
      const newRecords: PersonalRecordType[] = [];
      const eligibleForPr = input.setType !== 'WARMUP' && input.weightKg > 0;

      if (eligibleForPr) {
        const currentRecords = await tx.personalRecord.findMany({
          where: {
            userId: input.userId,
            exerciseId: input.exerciseId,
          },
        });

        const byType = new Map(currentRecords.map((r) => [r.recordType, r]));

        const checks: Array<{ type: PersonalRecordType; candidate: number }> = [
          { type: 'MAX_WEIGHT', candidate: input.weightKg },
          { type: 'ESTIMATED_1RM', candidate: input.estimated1RmKg },
          { type: 'MAX_SET_VOLUME', candidate: input.volumeKg },
        ];

        for (const check of checks) {
          const existing = byType.get(check.type);
          if (!existing || check.candidate > Number(existing.valueKg)) {
            newRecords.push(check.type);
          }
        }
      }

      const createdSet = await tx.workoutSet.create({
        data: {
          sessionId: input.sessionId,
          userId: input.userId,
          exerciseId: input.exerciseId,
          setNumber,
          setType: input.setType,
          inputWeight: input.inputWeight,
          inputUnit: input.inputUnit,
          weightKg: input.weightKg,
          reps: input.reps,
          volumeKg: input.volumeKg,
          estimated1RmKg: input.estimated1RmKg,
          isPersonalRecord: newRecords.length > 0,
          notes: input.notes ?? null,
        },
        include: setInclude,
      });

      // Persistir los nuevos PRs vinculados al set creado
      if (newRecords.length > 0) {
        const valueByType: Record<PersonalRecordType, number> = {
          MAX_WEIGHT: input.weightKg,
          ESTIMATED_1RM: input.estimated1RmKg,
          MAX_SET_VOLUME: input.volumeKg,
        };

        for (const recordType of newRecords) {
          await tx.personalRecord.upsert({
            where: {
              userId_exerciseId_recordType: {
                userId: input.userId,
                exerciseId: input.exerciseId,
                recordType,
              },
            },
            create: {
              userId: input.userId,
              exerciseId: input.exerciseId,
              recordType,
              valueKg: valueByType[recordType],
              reps: input.reps,
              workoutSetId: createdSet.id,
              achievedAt: createdSet.completedAt,
            },
            update: {
              valueKg: valueByType[recordType],
              reps: input.reps,
              workoutSetId: createdSet.id,
              achievedAt: createdSet.completedAt,
            },
          });
        }
      }

      const volumeAgg = await tx.workoutSet.aggregate({
        where: {
          sessionId: input.sessionId,
          userId: input.userId,
          setType: { not: 'WARMUP' },
        },
        _sum: { volumeKg: true },
      });

      const sessionTotalVolumeKg = round2(Number(volumeAgg._sum.volumeKg ?? 0));

      await tx.workoutSession.update({
        where: { id: input.sessionId },
        data: { totalVolumeKg: sessionTotalVolumeKg },
      });

      return {
        set: mapSet(createdSet),
        newRecords,
        sessionTotalVolumeKg,
      };
    });
  }

  public async updateSet(input: {
    sessionId: string;
    setId: string;
    userId: string;
    setType?: SetType;
    inputWeight?: number;
    inputUnit?: WeightUnit;
    weightKg?: number;
    reps?: number;
    volumeKg?: number;
    estimated1RmKg?: number;
    notes?: string | null;
  }): Promise<{ set: WorkoutSetEntity; sessionTotalVolumeKg: number } | null> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.workoutSet.findFirst({
        where: {
          id: input.setId,
          sessionId: input.sessionId,
          userId: input.userId,
        },
      });

      if (!existing) return null;

      const updated = await tx.workoutSet.update({
        where: { id: input.setId },
        data: {
          ...(input.setType !== undefined ? { setType: input.setType } : {}),
          ...(input.inputWeight !== undefined
            ? { inputWeight: input.inputWeight }
            : {}),
          ...(input.inputUnit !== undefined ? { inputUnit: input.inputUnit } : {}),
          ...(input.weightKg !== undefined ? { weightKg: input.weightKg } : {}),
          ...(input.reps !== undefined ? { reps: input.reps } : {}),
          ...(input.volumeKg !== undefined ? { volumeKg: input.volumeKg } : {}),
          ...(input.estimated1RmKg !== undefined
            ? { estimated1RmKg: input.estimated1RmKg }
            : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        include: setInclude,
      });

      const volumeAgg = await tx.workoutSet.aggregate({
        where: {
          sessionId: input.sessionId,
          userId: input.userId,
          setType: { not: 'WARMUP' },
        },
        _sum: { volumeKg: true },
      });

      const sessionTotalVolumeKg = round2(Number(volumeAgg._sum.volumeKg ?? 0));

      await tx.workoutSession.update({
        where: { id: input.sessionId },
        data: { totalVolumeKg: sessionTotalVolumeKg },
      });

      await this.recalculatePersonalRecords(tx, input.userId, [
        existing.exerciseId,
      ]);

      return {
        set: mapSet(updated),
        sessionTotalVolumeKg,
      };
    });
  }

  public async deleteSet(input: {
    sessionId: string;
    setId: string;
    userId: string;
  }): Promise<{ sessionTotalVolumeKg: number } | null> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.workoutSet.findFirst({
        where: {
          id: input.setId,
          sessionId: input.sessionId,
          userId: input.userId,
        },
        select: { id: true, exerciseId: true },
      });

      if (!existing) return null;

      await tx.workoutSet.delete({
        where: { id: existing.id },
      });

      const volumeAgg = await tx.workoutSet.aggregate({
        where: {
          sessionId: input.sessionId,
          userId: input.userId,
          setType: { not: 'WARMUP' },
        },
        _sum: { volumeKg: true },
      });

      const sessionTotalVolumeKg = round2(Number(volumeAgg._sum.volumeKg ?? 0));

      await tx.workoutSession.update({
        where: { id: input.sessionId },
        data: { totalVolumeKg: sessionTotalVolumeKg },
      });

      await this.recalculatePersonalRecords(tx, input.userId, [
        existing.exerciseId,
      ]);

      return { sessionTotalVolumeKg };
    });
  }

  public async finishSession(input: {
    sessionId: string;
    userId: string;
    status: Extract<WorkoutStatus, 'COMPLETED' | 'CANCELLED'>;
    notes?: string | null;
  }): Promise<WorkoutSessionEntity | null> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.workoutSession.findFirst({
        where: {
          id: input.sessionId,
          userId: input.userId,
          status: 'IN_PROGRESS',
        },
        select: {
          id: true,
          startedAt: true,
          sets: { select: { exerciseId: true } },
        },
      });

      if (!existing) return null;

      const completedAt = new Date();
      const durationSeconds = Math.max(
        1,
        Math.round((completedAt.getTime() - existing.startedAt.getTime()) / 1000),
      );

      const updated = await tx.workoutSession.update({
        where: { id: existing.id },
        data: {
          status: input.status,
          completedAt,
          durationSeconds,
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        include: sessionInclude,
      });

      // Si el usuario descarta/cancela la sesión, recalcular PRs para no dejar récords huérfanos
      if (input.status === 'CANCELLED' && existing.sets.length > 0) {
        await this.recalculatePersonalRecords(
          tx,
          input.userId,
          existing.sets.map((s) => s.exerciseId),
        );
      }

      return mapSession(updated);
    });
  }

  public async listCompletedHistory(input: {
    userId: string;
    page: number;
    limit: number;
    month?: string;
  }): Promise<PaginatedWorkoutHistory> {
    let dateRange: Prisma.DateTimeFilter | undefined;
    if (input.month && /^\d{4}-\d{2}$/.test(input.month)) {
      const [yearStr, monthStr] = input.month.split('-');
      const year = Number(yearStr);
      const monthIndex = Number(monthStr) - 1;
      const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0));
      const end = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0));
      dateRange = { gte: start, lt: end };
    }

    const where: Prisma.WorkoutSessionWhereInput = {
      userId: input.userId,
      status: 'COMPLETED',
      ...(dateRange ? { startedAt: dateRange } : {}),
    };

    const skip = (input.page - 1) * input.limit;

    const [total, records] = await this.prisma.$transaction([
      this.prisma.workoutSession.count({ where }),
      this.prisma.workoutSession.findMany({
        where,
        orderBy: { startedAt: 'desc' },
        skip,
        take: input.limit,
        include: {
          sets: {
            select: {
              isPersonalRecord: true,
              exercise: { select: { nameEs: true } },
            },
          },
        },
      }),
    ]);

    return {
      items: records.map((session) => ({
        id: session.id,
        routineId: session.routineId,
        title: session.title,
        status: session.status,
        startedAt: session.startedAt,
        completedAt: session.completedAt,
        durationSeconds: session.durationSeconds,
        totalVolumeKg: Number(session.totalVolumeKg),
        notes: session.notes,
        totalSets: session.sets.length,
        prCount: session.sets.filter((s) => s.isPersonalRecord).length,
        exerciseNamesEs: Array.from(
          new Set(session.sets.map((s) => s.exercise.nameEs)),
        ),
      })),
      pagination: {
        page: input.page,
        limit: input.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / input.limit)),
      },
    };
  }

  public async deleteSessionByIdAndUserId(
    sessionId: string,
    userId: string,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      // Verificación estricta anti-IDOR
      const existing = await tx.workoutSession.findFirst({
        where: { id: sessionId, userId },
        select: {
          id: true,
          sets: {
            select: { exerciseId: true },
          },
        },
      });

      if (!existing) return false;

      const affectedExerciseIds = Array.from(
        new Set(existing.sets.map((s) => s.exerciseId)),
      );

      await tx.workoutSession.delete({
        where: { id: existing.id },
      });

      // Recalcular PRs de los ejercicios afectados para mantener integridad estadística
      await this.recalculatePersonalRecords(tx, userId, affectedExerciseIds);

      return true;
    });
  }

  public async getLastPerformanceForExercises(
    userId: string,
    exerciseIds: string[],
    excludeSessionId?: string,
  ): Promise<Record<string, ExerciseLastPerformance>> {
    const uniqueIds = Array.from(new Set(exerciseIds));
    if (uniqueIds.length === 0) return {};

    // Obtiene las series más recientes del usuario para estos ejercicios en sesiones completadas
    const recentSets = await this.prisma.workoutSet.findMany({
      where: {
        userId,
        exerciseId: { in: uniqueIds },
        session: {
          status: 'COMPLETED',
          ...(excludeSessionId ? { id: { not: excludeSessionId } } : {}),
        },
      },
      orderBy: [{ completedAt: 'desc' }, { setNumber: 'asc' }],
      take: uniqueIds.length * 12,
      select: {
        exerciseId: true,
        sessionId: true,
        setNumber: true,
        inputWeight: true,
        inputUnit: true,
        weightKg: true,
        reps: true,
        estimated1RmKg: true,
        completedAt: true,
      },
    });

    const latestSessionByExercise = new Map<string, string>();
    const groupedSets = new Map<string, typeof recentSets>();

    for (const set of recentSets) {
      const assignedSession = latestSessionByExercise.get(set.exerciseId);
      if (!assignedSession) {
        latestSessionByExercise.set(set.exerciseId, set.sessionId);
        groupedSets.set(set.exerciseId, [set]);
      } else if (assignedSession === set.sessionId) {
        groupedSets.get(set.exerciseId)!.push(set);
      }
    }

    const result: Record<string, ExerciseLastPerformance> = {};

    for (const [exerciseId, sets] of groupedSets.entries()) {
      const sorted = [...sets].sort((a, b) => a.setNumber - b.setNumber);
      let bestWeightKg = 0;
      let bestRepsAtMaxWeight = 0;

      for (const s of sorted) {
        const w = Number(s.weightKg);
        if (w > bestWeightKg || (w === bestWeightKg && s.reps > bestRepsAtMaxWeight)) {
          bestWeightKg = w;
          bestRepsAtMaxWeight = s.reps;
        }
      }

      result[exerciseId] = {
        exerciseId,
        lastSessionDate: sorted[0]!.completedAt,
        bestWeightKg,
        bestRepsAtMaxWeight,
        sets: sorted.map((s) => ({
          setNumber: s.setNumber,
          inputWeight: Number(s.inputWeight),
          inputUnit: s.inputUnit,
          weightKg: Number(s.weightKg),
          reps: s.reps,
          estimated1RmKg: Number(s.estimated1RmKg),
        })),
      };
    }

    return result;
  }
}
