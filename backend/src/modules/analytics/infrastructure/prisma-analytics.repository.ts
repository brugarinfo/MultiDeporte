import type { PersonalRecordType, PrismaClient } from '@prisma/client';
import { round2 } from '../../workouts/domain/epley.calculator.js';
import type {
  AnalyticsSummary,
  ExerciseProgressPoint,
  ExerciseProgressReport,
  IAnalyticsRepository,
  MonthlyProgressItem,
  PersonalRecordItem,
  TrainedExerciseOption,
} from '../domain/analytics.repository.interface.js';

const MONTHS_SHORT_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

const MONTHS_FULL_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function getMonthKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

const PR_LABEL_ES: Record<PersonalRecordType, string> = {
  MAX_WEIGHT: 'Peso máximo',
  ESTIMATED_1RM: '1RM estimado (Epley)',
  MAX_SET_VOLUME: 'Mayor volumen en serie',
};

function getMondayIso(date: Date): string {
  const copy = new Date(date);
  const day = copy.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setUTCDate(copy.getUTCDate() + diff);
  return copy.toISOString().slice(0, 10);
}

export class PrismaAnalyticsRepository implements IAnalyticsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async getSummaryByUserId(userId: string): Promise<AnalyticsSummary> {
    const now = Date.now();
    const date7DaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const date30DaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const date8WeeksAgo = new Date(now - 56 * 24 * 60 * 60 * 1000);

    const [
      completedSessions,
      totalSetsLogged,
      totalPersonalRecords,
      allWorkingSets,
    ] = await Promise.all([
      this.prisma.workoutSession.findMany({
        where: { userId, status: 'COMPLETED' },
        select: {
          id: true,
          startedAt: true,
          durationSeconds: true,
          totalVolumeKg: true,
          sets: {
            select: {
              isPersonalRecord: true,
            },
          },
        },
        orderBy: { startedAt: 'asc' },
      }),
      this.prisma.workoutSet.count({
        where: {
          userId,
          session: { status: 'COMPLETED' },
        },
      }),
      this.prisma.personalRecord.count({
        where: { userId },
      }),
      this.prisma.workoutSet.findMany({
        where: {
          userId,
          session: { status: 'COMPLETED' },
        },
        select: {
          sessionId: true,
          exerciseId: true,
          completedAt: true,
          exercise: {
            select: {
              nameEs: true,
              bodyPartEs: true,
              targetMuscleEs: true,
            },
          },
        },
      }),
    ]);

    let totalVolumeKg = 0;
    let workoutsLast7Days = 0;
    let workoutsLast30Days = 0;
    const weeklyMap = new Map<string, { volumeKg: number; sessions: number }>();
    const monthlyMap = new Map<
      string,
      {
        sessionsCount: number;
        totalVolumeKg: number;
        totalSets: number;
        totalDurationSeconds: number;
        prCount: number;
      }
    >();

    // Inicializar los últimos 6 meses calendario para una vista continua mes a mes
    const nowDate = new Date();
    for (let offset = 5; offset >= 0; offset -= 1) {
      const ref = new Date(
        Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth() - offset, 1),
      );
      monthlyMap.set(getMonthKey(ref), {
        sessionsCount: 0,
        totalVolumeKg: 0,
        totalSets: 0,
        totalDurationSeconds: 0,
        prCount: 0,
      });
    }

    for (const session of completedSessions) {
      const vol = Number(session.totalVolumeKg);
      totalVolumeKg += vol;
      if (session.startedAt >= date7DaysAgo) workoutsLast7Days += 1;
      if (session.startedAt >= date30DaysAgo) workoutsLast30Days += 1;

      if (session.startedAt >= date8WeeksAgo) {
        const weekKey = getMondayIso(session.startedAt);
        const current = weeklyMap.get(weekKey) ?? { volumeKg: 0, sessions: 0 };
        current.volumeKg = round2(current.volumeKg + vol);
        current.sessions += 1;
        weeklyMap.set(weekKey, current);
      }

      const monthKey = getMonthKey(session.startedAt);
      const mCurrent = monthlyMap.get(monthKey) ?? {
        sessionsCount: 0,
        totalVolumeKg: 0,
        totalSets: 0,
        totalDurationSeconds: 0,
        prCount: 0,
      };
      mCurrent.sessionsCount += 1;
      mCurrent.totalVolumeKg = round2(mCurrent.totalVolumeKg + vol);
      mCurrent.totalSets += session.sets.length;
      mCurrent.totalDurationSeconds += session.durationSeconds ?? 0;
      mCurrent.prCount += session.sets.filter((s) => s.isPersonalRecord).length;
      monthlyMap.set(monthKey, mCurrent);
    }

    const sortedMonthKeys = Array.from(monthlyMap.keys()).sort((a, b) =>
      a.localeCompare(b),
    );
    const monthlyProgress: MonthlyProgressItem[] = sortedMonthKeys.map(
      (monthKey, index) => {
        const entry = monthlyMap.get(monthKey)!;
        const [yearStr, monthStr] = monthKey.split('-');
        const year = Number(yearStr);
        const monthIdx = Number(monthStr) - 1;
        const prevEntry =
          index > 0 ? monthlyMap.get(sortedMonthKeys[index - 1]!) : undefined;

        let deltaVolumePct: number | null = null;
        if (prevEntry && prevEntry.totalVolumeKg > 0) {
          deltaVolumePct = round2(
            ((entry.totalVolumeKg - prevEntry.totalVolumeKg) /
              prevEntry.totalVolumeKg) *
              100,
          );
        }

        return {
          monthKey,
          shortLabelEs: `${MONTHS_SHORT_ES[monthIdx] ?? monthStr} ${String(year).slice(-2)}`,
          fullLabelEs: `${MONTHS_FULL_ES[monthIdx] ?? monthStr} ${year}`,
          sessionsCount: entry.sessionsCount,
          totalVolumeKg: entry.totalVolumeKg,
          totalSets: entry.totalSets,
          totalDurationSeconds: entry.totalDurationSeconds,
          prCount: entry.prCount,
          avgVolumePerSessionKg:
            entry.sessionsCount > 0
              ? round2(entry.totalVolumeKg / entry.sessionsCount)
              : 0,
          deltaVolumePct,
        };
      },
    );

    const exerciseMap = new Map<
      string,
      {
        exerciseId: string;
        nameEs: string;
        bodyPartEs: string;
        targetMuscleEs: string;
        sessions: Set<string>;
        lastTrainedAt: Date;
      }
    >();

    for (const set of allWorkingSets) {
      const existing = exerciseMap.get(set.exerciseId);
      if (!existing) {
        exerciseMap.set(set.exerciseId, {
          exerciseId: set.exerciseId,
          nameEs: set.exercise.nameEs,
          bodyPartEs: set.exercise.bodyPartEs,
          targetMuscleEs: set.exercise.targetMuscleEs,
          sessions: new Set([set.sessionId]),
          lastTrainedAt: set.completedAt,
        });
      } else {
        existing.sessions.add(set.sessionId);
        if (set.completedAt > existing.lastTrainedAt) {
          existing.lastTrainedAt = set.completedAt;
        }
      }
    }

    const trainedExercises: TrainedExerciseOption[] = Array.from(
      exerciseMap.values(),
    )
      .map((item) => ({
        exerciseId: item.exerciseId,
        nameEs: item.nameEs,
        bodyPartEs: item.bodyPartEs,
        targetMuscleEs: item.targetMuscleEs,
        sessionsCount: item.sessions.size,
        lastTrainedAt: item.lastTrainedAt,
      }))
      .sort((a, b) => b.lastTrainedAt.getTime() - a.lastTrainedAt.getTime());

    const weeklyVolumeTrend = Array.from(weeklyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([weekStart, data]) => ({
        weekStart,
        volumeKg: data.volumeKg,
        sessions: data.sessions,
      }));

    return {
      totalCompletedWorkouts: completedSessions.length,
      workoutsLast7Days,
      workoutsLast30Days,
      totalVolumeKg: round2(totalVolumeKg),
      totalSetsLogged,
      totalPersonalRecords,
      weeklyVolumeTrend,
      monthlyProgress,
      trainedExercises,
    };
  }

  public async getExerciseProgressByUserId(input: {
    userId: string;
    exerciseId: string;
    sinceDate?: Date;
  }): Promise<ExerciseProgressReport | null> {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id: input.exerciseId },
      select: {
        id: true,
        name: true,
        nameEs: true,
        bodyPartEs: true,
        targetMuscleEs: true,
        equipmentEs: true,
      },
    });

    if (!exercise) return null;

    const [sets, prs] = await Promise.all([
      this.prisma.workoutSet.findMany({
        where: {
          userId: input.userId,
          exerciseId: input.exerciseId,
          setType: { not: 'WARMUP' },
          session: {
            status: 'COMPLETED',
            ...(input.sinceDate ? { startedAt: { gte: input.sinceDate } } : {}),
          },
        },
        orderBy: [{ completedAt: 'asc' }],
        select: {
          sessionId: true,
          weightKg: true,
          reps: true,
          volumeKg: true,
          estimated1RmKg: true,
          completedAt: true,
          session: {
            select: {
              startedAt: true,
            },
          },
        },
      }),
      this.prisma.personalRecord.findMany({
        where: {
          userId: input.userId,
          exerciseId: input.exerciseId,
        },
      }),
    ]);

    const bySession = new Map<string, ExerciseProgressPoint>();

    for (const set of sets) {
      const weightKg = Number(set.weightKg);
      const volumeKg = Number(set.volumeKg);
      const est1Rm = Number(set.estimated1RmKg);
      const sessionDate = set.session.startedAt;

      const existing = bySession.get(set.sessionId);
      if (!existing) {
        bySession.set(set.sessionId, {
          sessionId: set.sessionId,
          date: sessionDate.toISOString().slice(0, 10),
          completedAt: sessionDate,
          maxWeightKg: round2(weightKg),
          totalVolumeKg: round2(volumeKg),
          estimated1RmKg: round2(est1Rm),
          totalSets: 1,
          totalReps: set.reps,
        });
      } else {
        existing.maxWeightKg = round2(Math.max(existing.maxWeightKg, weightKg));
        existing.totalVolumeKg = round2(existing.totalVolumeKg + volumeKg);
        existing.estimated1RmKg = round2(
          Math.max(existing.estimated1RmKg, est1Rm),
        );
        existing.totalSets += 1;
        existing.totalReps += set.reps;
      }
    }

    const prMap = new Map(prs.map((r) => [r.recordType, Number(r.valueKg)]));

    return {
      exercise: {
        ...exercise,
        mediaUrl: `/api/v1/exercises/${exercise.id}/media`,
      },
      points: Array.from(bySession.values()).sort(
        (a, b) => a.completedAt.getTime() - b.completedAt.getTime(),
      ),
      personalRecords: {
        maxWeightKg: prMap.get('MAX_WEIGHT') ?? null,
        estimated1RmKg: prMap.get('ESTIMATED_1RM') ?? null,
        maxSetVolumeKg: prMap.get('MAX_SET_VOLUME') ?? null,
      },
    };
  }

  public async getPersonalRecordsByUserId(
    userId: string,
  ): Promise<PersonalRecordItem[]> {
    const records = await this.prisma.personalRecord.findMany({
      where: { userId },
      orderBy: { achievedAt: 'desc' },
      include: {
        exercise: {
          select: {
            nameEs: true,
            bodyPartEs: true,
            targetMuscleEs: true,
          },
        },
      },
    });

    return records.map((record) => ({
      id: record.id,
      exerciseId: record.exerciseId,
      exerciseNameEs: record.exercise.nameEs,
      bodyPartEs: record.exercise.bodyPartEs,
      targetMuscleEs: record.exercise.targetMuscleEs,
      recordType: record.recordType,
      recordLabelEs: PR_LABEL_ES[record.recordType],
      valueKg: Number(record.valueKg),
      reps: record.reps,
      achievedAt: record.achievedAt,
    }));
  }
}
