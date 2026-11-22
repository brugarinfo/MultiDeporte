import type { Routine, WorkoutHistoryItem } from './types';

// Índice de día de semana ISO: 0 = Lunes, 1 = Martes, ..., 6 = Domingo
export const WEEKDAYS_META = [
  { index: 0, short: 'L', label: 'Lun', full: 'Lunes' },
  { index: 1, short: 'M', label: 'Mar', full: 'Martes' },
  { index: 2, short: 'X', label: 'Mié', full: 'Miércoles' },
  { index: 3, short: 'J', label: 'Jue', full: 'Jueves' },
  { index: 4, short: 'V', label: 'Vie', full: 'Viernes' },
  { index: 5, short: 'S', label: 'Sáb', full: 'Sábado' },
  { index: 6, short: 'D', label: 'Dom', full: 'Domingo' },
] as const;

export interface SchedulePreferences {
  /** Días habituales de entrenamiento (0=Lun .. 6=Dom), ordenados */
  trainingDays: number[];
  /** Fechas YYYY-MM-DD en las que el usuario indicó "hoy no pude ir" */
  skippedDates: string[];
  /** IDs de rutinas omitidas manualmente esta semana (clave weekKey -> routineIds[]) */
  dismissedRoutineIdsByWeek: Record<string, string[]>;
}

export interface AdaptiveDaySlot {
  weekdayIndex: number; // 0=Lun .. 6=Dom
  short: string;
  label: string;
  full: string;
  dateKey: string; // YYYY-MM-DD
  dayNum: number;
  isPast: boolean;
  isToday: boolean;
  isFuture: boolean;
  isScheduledBase: boolean;
  isSkippedManually: boolean;
  status:
    | 'COMPLETED'
    | 'MISSED'
    | 'RECOVER_TODAY'
    | 'TODAY_SCHEDULED'
    | 'RESCHEDULED'
    | 'UPCOMING'
    | 'REST';
  assignedRoutine: Routine | null;
  assignedLetter: string | null;
  missedFromDayLabel?: string;
}

export interface RoutineWeekStatus {
  routine: Routine;
  letter: string;
  status: 'COMPLETED' | 'RECOVER_TODAY' | 'TODAY' | 'RESCHEDULED' | 'UPCOMING' | 'SKIPPED';
  originalDayLabel: string | null;
  currentDayLabel: string | null;
  wasRescheduled: boolean;
  missedDayLabel: string | null;
}

export interface AdaptiveScheduleResult {
  weekKey: string;
  trainingDays: number[];
  days: AdaptiveDaySlot[];
  routineStatuses: RoutineWeekStatus[];
  /** Rutina recomendada para hacer HOY (prioriza la del día faltado si existe) */
  todayRoutine: Routine | null;
  todayRoutineLetter: string | null;
  todayIsRecovery: boolean;
  missedRoutinesCount: number;
  missedDayLabels: string[];
  pendingRoutines: Routine[];
  completedThisWeekCount: number;
  plannedThisWeekCount: number;
  wasRestructured: boolean;
  todaySkippedManually: boolean;
  nextAvailableDayLabel: string | null;
}

export interface RestructuredExerciseBlock {
  exerciseId: string;
  nameEs: string;
  targetMuscleEs: string;
  equipmentEs: string;
  mediaUrl: string;
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  planNotes: string | null;
}

export function getDefaultTrainingDays(count: number): number[] {
  const clamped = Math.max(1, Math.min(7, Math.round(count)));
  const presets: Record<number, number[]> = {
    1: [0],
    2: [0, 3],
    3: [0, 2, 4],
    4: [0, 1, 3, 4],
    5: [0, 1, 2, 3, 4],
    6: [0, 1, 2, 3, 4, 5],
    7: [0, 1, 2, 3, 4, 5, 6],
  };
  return presets[clamped] ?? [0, 2, 4];
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMondayOfWeek(referenceDate = new Date()): Date {
  const d = new Date(referenceDate);
  d.setHours(0, 0, 0, 0);
  const jsDay = d.getDay(); // 0=Dom, 1=Lun..6=Sab
  const offset = jsDay === 0 ? -6 : 1 - jsDay;
  d.setDate(d.getDate() + offset);
  return d;
}

export function getIsoWeekdayIndex(date = new Date()): number {
  const jsDay = date.getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

function getStorageKey(userId: string): string {
  return `multideporte-adaptive-schedule:${userId}`;
}

export function loadSchedulePreferences(
  userId: string | undefined,
  fallbackDaysCount: number,
): SchedulePreferences {
  const defaults: SchedulePreferences = {
    trainingDays: getDefaultTrainingDays(fallbackDaysCount),
    skippedDates: [],
    dismissedRoutineIdsByWeek: {},
  };

  if (!userId) return defaults;

  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SchedulePreferences>;
    const validDays = Array.isArray(parsed.trainingDays)
      ? Array.from(
          new Set(
            parsed.trainingDays.filter(
              (n): n is number => typeof n === 'number' && n >= 0 && n <= 6,
            ),
          ),
        ).sort((a, b) => a - b)
      : defaults.trainingDays;

    return {
      trainingDays: validDays.length > 0 ? validDays : defaults.trainingDays,
      skippedDates: Array.isArray(parsed.skippedDates)
        ? parsed.skippedDates.filter((s): s is string => typeof s === 'string')
        : [],
      dismissedRoutineIdsByWeek:
        parsed.dismissedRoutineIdsByWeek &&
        typeof parsed.dismissedRoutineIdsByWeek === 'object'
          ? parsed.dismissedRoutineIdsByWeek
          : {},
    };
  } catch {
    return defaults;
  }
}

export function saveSchedulePreferences(
  userId: string | undefined,
  prefs: SchedulePreferences,
): void {
  if (!userId) return;
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(prefs));
  } catch {
    // ignore storage quota issues
  }
}

/**
 * Ordena las rutinas del microciclo activo (prioriza dayNumber ascendente).
 */
function sortMicrocycleRoutines(routines: Routine[]): Routine[] {
  return [...routines].sort((a, b) => {
    const dayA = a.dayNumber ?? 99;
    const dayB = b.dayNumber ?? 99;
    if (dayA !== dayB) return dayA - dayB;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

/**
 * Motor adaptativo semanal:
 * - Detecta qué días de tu microciclo faltaste esta semana.
 * - Muestra en HOY la rutina del día que faltaste (para que no pierdas el estímulo).
 * - Reestructura automáticamente las rutinas restantes hacia los próximos días disponibles.
 */
export function computeAdaptiveSchedule({
  routines,
  history,
  prefs,
  now = new Date(),
}: {
  routines: Routine[];
  history: WorkoutHistoryItem[];
  prefs: SchedulePreferences;
  now?: Date;
}): AdaptiveScheduleResult {
  const monday = getMondayOfWeek(now);
  const weekKey = toLocalDateKey(monday);
  const todayKey = toLocalDateKey(now);
  const todayWeekday = getIsoWeekdayIndex(now);

  const orderedRoutines = sortMicrocycleRoutines(routines);
  const letterById = new Map<string, string>();
  orderedRoutines.forEach((r, i) => {
    letterById.set(r.id, String.fromCharCode(65 + (i % 26)));
  });

  // Asegurar que haya suficientes días configurados o usar los elegidos
  const trainingDays =
    prefs.trainingDays.length > 0
      ? [...prefs.trainingDays].sort((a, b) => a - b)
      : getDefaultTrainingDays(orderedRoutines.length || 3);

  const weekDates = WEEKDAYS_META.map((meta) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + meta.index);
    const dateKey = toLocalDateKey(d);
    return {
      ...meta,
      dateKey,
      dayNum: d.getDate(),
      isPast: meta.index < todayWeekday,
      isToday: meta.index === todayWeekday,
      isFuture: meta.index > todayWeekday,
    };
  });

  const weekDateKeys = new Set(weekDates.map((d) => d.dateKey));
  const skippedSet = new Set(prefs.skippedDates);
  const dismissedRoutineIds = new Set(
    prefs.dismissedRoutineIdsByWeek[weekKey] ?? [],
  );

  // Entrenamientos completados esta semana
  const weekWorkouts = history.filter((w) => {
    const dk = toLocalDateKey(new Date(w.startedAt));
    return weekDateKeys.has(dk);
  });

  const completedDateKeys = new Set<string>();
  const completedRoutineIds = new Set<string>();
  const completedByDate = new Map<string, WorkoutHistoryItem>();

  for (const w of weekWorkouts) {
    const dk = toLocalDateKey(new Date(w.startedAt));
    completedDateKeys.add(dk);
    if (!completedByDate.has(dk)) {
      completedByDate.set(dk, w);
    }
    if (w.routineId) {
      completedRoutineIds.add(w.routineId);
    }
  }

  // Asignación base: cada rutina del plan se empareja con su día programado
  const plannedCount = Math.min(orderedRoutines.length, trainingDays.length);
  const baseAssignmentByDay = new Map<number, Routine>();
  const baseDayByRoutineId = new Map<number | string, number>();

  for (let i = 0; i < plannedCount; i++) {
    const routine = orderedRoutines[i]!;
    const dayIdx = trainingDays[i]!;
    baseAssignmentByDay.set(dayIdx, routine);
    baseDayByRoutineId.set(routine.id, dayIdx);
  }

  // Si hay más entrenamientos libres completados que routineIds emparejados, contar cumplimiento general
  const unmatchedCompletedWorkouts = weekWorkouts.filter(
    (w) => !w.routineId || !baseDayByRoutineId.has(w.routineId),
  ).length;

  // Identificar qué rutinas del microciclo fueron completadas, faltadas o siguen pendientes
  const missedEntries: Array<{ routine: Routine; missedDayIdx: number }> = [];
  const upcomingBaseEntries: Array<{ routine: Routine; baseDayIdx: number }> = [];
  const routineStatusMap = new Map<string, RoutineWeekStatus>();

  let extraCredits = unmatchedCompletedWorkouts;

  for (let i = 0; i < plannedCount; i++) {
    const routine = orderedRoutines[i]!;
    const baseDayIdx = trainingDays[i]!;
    const letter = letterById.get(routine.id) ?? 'A';
    const dayMeta = weekDates[baseDayIdx]!;

    const isCompletedDirect = completedRoutineIds.has(routine.id);
    const isCompletedOnBaseDay = completedDateKeys.has(dayMeta.dateKey);
    const isDismissed = dismissedRoutineIds.has(routine.id);

    if (isCompletedDirect || isCompletedOnBaseDay) {
      routineStatusMap.set(routine.id, {
        routine,
        letter,
        status: 'COMPLETED',
        originalDayLabel: dayMeta.label,
        currentDayLabel: dayMeta.label,
        wasRescheduled: false,
        missedDayLabel: null,
      });
      continue;
    }

    if (isDismissed) {
      routineStatusMap.set(routine.id, {
        routine,
        letter,
        status: 'SKIPPED',
        originalDayLabel: dayMeta.label,
        currentDayLabel: null,
        wasRescheduled: false,
        missedDayLabel: dayMeta.label,
      });
      continue;
    }

    const wasBaseDayMissed =
      baseDayIdx < todayWeekday ||
      (baseDayIdx === todayWeekday && skippedSet.has(todayKey));

    if (wasBaseDayMissed) {
      if (extraCredits > 0) {
        extraCredits--;
        routineStatusMap.set(routine.id, {
          routine,
          letter,
          status: 'COMPLETED',
          originalDayLabel: dayMeta.label,
          currentDayLabel: dayMeta.label,
          wasRescheduled: false,
          missedDayLabel: null,
        });
      } else {
        missedEntries.push({ routine, missedDayIdx: baseDayIdx });
      }
    } else {
      upcomingBaseEntries.push({ routine, baseDayIdx });
    }
  }

  // Cola adaptativa de rutinas pendientes: PRIMERO las que faltaste, LUEGO las que venían después
  const pendingQueue: Array<{
    routine: Routine;
    originalDayIdx: number;
    isMissed: boolean;
  }> = [
    ...missedEntries.map((m) => ({
      routine: m.routine,
      originalDayIdx: m.missedDayIdx,
      isMissed: true,
    })),
    ...upcomingBaseEntries.map((u) => ({
      routine: u.routine,
      originalDayIdx: u.baseDayIdx,
      isMissed: false,
    })),
  ];

  // Días disponibles desde hoy hasta el domingo (excluyendo hoy si el usuario marcó "hoy no pude ir" o ya entrenó hoy)
  const todaySkippedManually = skippedSet.has(todayKey);
  const trainedToday = completedDateKeys.has(todayKey);

  // Construir slots disponibles ordenados inteligentemente:
  // 1) Si hoy no se saltó y no se entrenó todavía: si hay faltas o hoy es día programado, HOY es el primer slot!
  // 2) Luego los días programados restantes de la semana (> todayWeekday)
  // 3) Si aún sobran rutinas por reacomodar, usar días libres restantes (> todayWeekday, ej. Sábado/Domingo)
  const remainingScheduledDays = trainingDays.filter((d) => d > todayWeekday);
  const remainingFreeDays = [0, 1, 2, 3, 4, 5, 6].filter(
    (d) => d > todayWeekday && !trainingDays.includes(d),
  );

  const availableSlots: number[] = [];
  if (
    !todaySkippedManually &&
    !trainedToday &&
    (missedEntries.length > 0 || trainingDays.includes(todayWeekday))
  ) {
    availableSlots.push(todayWeekday);
  }
  availableSlots.push(...remainingScheduledDays);
  availableSlots.push(...remainingFreeDays);

  // Ordenar los slots elegidos cronológicamente después de tomar los necesarios
  const neededSlots = availableSlots
    .slice(0, pendingQueue.length)
    .sort((a, b) => a - b);

  // Si hoy está dentro de availableSlots y hay una rutina faltada, aseguramos que hoy reciba la rutina faltada
  const adaptiveDayAssignment = new Map<
    number,
    {
      routine: Routine;
      originalDayIdx: number;
      isMissed: boolean;
    }
  >();

  let wasRestructured = false;

  pendingQueue.forEach((entry, idx) => {
    const targetDayIdx = neededSlots[idx];
    const letter = letterById.get(entry.routine.id) ?? 'A';
    const origLabel = WEEKDAYS_META[entry.originalDayIdx]!.label;

    if (targetDayIdx === undefined) {
      // No quedan días libres esta semana: queda pendiente para la próxima sesión o para comprimir
      wasRestructured = true;
      routineStatusMap.set(entry.routine.id, {
        routine: entry.routine,
        letter,
        status: 'RESCHEDULED',
        originalDayLabel: origLabel,
        currentDayLabel: 'Próx. turno',
        wasRescheduled: true,
        missedDayLabel: entry.isMissed ? origLabel : null,
      });
      return;
    }

    const targetLabel = WEEKDAYS_META[targetDayIdx]!.label;
    const moved = targetDayIdx !== entry.originalDayIdx;
    if (moved) wasRestructured = true;

    adaptiveDayAssignment.set(targetDayIdx, entry);

    let status: RoutineWeekStatus['status'] = 'UPCOMING';
    if (targetDayIdx === todayWeekday) {
      status = entry.isMissed ? 'RECOVER_TODAY' : 'TODAY';
    } else if (moved) {
      status = 'RESCHEDULED';
    }

    routineStatusMap.set(entry.routine.id, {
      routine: entry.routine,
      letter,
      status,
      originalDayLabel: origLabel,
      currentDayLabel: targetLabel,
      wasRescheduled: moved,
      missedDayLabel: entry.isMissed ? origLabel : null,
    });
  });

  // Agregar rutinas adicionales fuera de plannedCount (por si el usuario creó rutinas extra)
  for (let i = plannedCount; i < orderedRoutines.length; i++) {
    const routine = orderedRoutines[i]!;
    const letter = letterById.get(routine.id) ?? 'A';
    const done = completedRoutineIds.has(routine.id);
    routineStatusMap.set(routine.id, {
      routine,
      letter,
      status: done ? 'COMPLETED' : 'UPCOMING',
      originalDayLabel: null,
      currentDayLabel: null,
      wasRescheduled: false,
      missedDayLabel: null,
    });
  }

  // Construir los 7 días de la semana para la tira visual
  const days: AdaptiveDaySlot[] = weekDates.map((d) => {
    const isScheduledBase = trainingDays.includes(d.index);
    const isSkippedManually = skippedSet.has(d.dateKey);
    const completedWorkout = completedByDate.get(d.dateKey);
    const adaptiveEntry = adaptiveDayAssignment.get(d.index);
    const baseRoutine = baseAssignmentByDay.get(d.index) ?? null;

    if (completedWorkout) {
      const matched =
        orderedRoutines.find((r) => r.id === completedWorkout.routineId) ??
        baseRoutine;
      return {
        weekdayIndex: d.index,
        short: d.short,
        label: d.label,
        full: d.full,
        dateKey: d.dateKey,
        dayNum: d.dayNum,
        isPast: d.isPast,
        isToday: d.isToday,
        isFuture: d.isFuture,
        isScheduledBase,
        isSkippedManually,
        status: 'COMPLETED',
        assignedRoutine: matched,
        assignedLetter: matched ? (letterById.get(matched.id) ?? null) : null,
      };
    }

    if (d.isPast) {
      const missedThisDay =
        isScheduledBase &&
        baseRoutine !== null &&
        missedEntries.some((m) => m.missedDayIdx === d.index);

      return {
        weekdayIndex: d.index,
        short: d.short,
        label: d.label,
        full: d.full,
        dateKey: d.dateKey,
        dayNum: d.dayNum,
        isPast: true,
        isToday: false,
        isFuture: false,
        isScheduledBase,
        isSkippedManually,
        status: missedThisDay ? 'MISSED' : 'REST',
        assignedRoutine: missedThisDay ? baseRoutine : null,
        assignedLetter:
          missedThisDay && baseRoutine
            ? (letterById.get(baseRoutine.id) ?? null)
            : null,
      };
    }

    if (d.isToday) {
      if (isSkippedManually) {
        return {
          weekdayIndex: d.index,
          short: d.short,
          label: d.label,
          full: d.full,
          dateKey: d.dateKey,
          dayNum: d.dayNum,
          isPast: false,
          isToday: true,
          isFuture: false,
          isScheduledBase,
          isSkippedManually: true,
          status: 'MISSED',
          assignedRoutine: null,
          assignedLetter: null,
        };
      }

      if (adaptiveEntry) {
        return {
          weekdayIndex: d.index,
          short: d.short,
          label: d.label,
          full: d.full,
          dateKey: d.dateKey,
          dayNum: d.dayNum,
          isPast: false,
          isToday: true,
          isFuture: false,
          isScheduledBase,
          isSkippedManually: false,
          status: adaptiveEntry.isMissed ? 'RECOVER_TODAY' : 'TODAY_SCHEDULED',
          assignedRoutine: adaptiveEntry.routine,
          assignedLetter: letterById.get(adaptiveEntry.routine.id) ?? null,
          missedFromDayLabel: adaptiveEntry.isMissed
            ? WEEKDAYS_META[adaptiveEntry.originalDayIdx]!.full
            : undefined,
        };
      }

      return {
        weekdayIndex: d.index,
        short: d.short,
        label: d.label,
        full: d.full,
        dateKey: d.dateKey,
        dayNum: d.dayNum,
        isPast: false,
        isToday: true,
        isFuture: false,
        isScheduledBase,
        isSkippedManually: false,
        status: 'REST',
        assignedRoutine: null,
        assignedLetter: null,
      };
    }

    // Días futuros
    if (adaptiveEntry) {
      const moved = adaptiveEntry.originalDayIdx !== d.index;
      return {
        weekdayIndex: d.index,
        short: d.short,
        label: d.label,
        full: d.full,
        dateKey: d.dateKey,
        dayNum: d.dayNum,
        isPast: false,
        isToday: false,
        isFuture: true,
        isScheduledBase,
        isSkippedManually: false,
        status: moved ? 'RESCHEDULED' : 'UPCOMING',
        assignedRoutine: adaptiveEntry.routine,
        assignedLetter: letterById.get(adaptiveEntry.routine.id) ?? null,
        missedFromDayLabel: adaptiveEntry.isMissed
          ? WEEKDAYS_META[adaptiveEntry.originalDayIdx]!.label
          : undefined,
      };
    }

    return {
      weekdayIndex: d.index,
      short: d.short,
      label: d.label,
      full: d.full,
      dateKey: d.dateKey,
      dayNum: d.dayNum,
      isPast: false,
      isToday: false,
      isFuture: true,
      isScheduledBase,
      isSkippedManually: false,
      status: 'REST',
      assignedRoutine: null,
      assignedLetter: null,
    };
  });

  // Rutina sugerida para hoy (si hay faltadas, muestra la primera faltada; si no, la de hoy o la próxima pendiente)
  const todaySlot = days[todayWeekday];
  let todayRoutine: Routine | null = todaySlot?.assignedRoutine ?? null;
  let todayIsRecovery = todaySlot?.status === 'RECOVER_TODAY';

  if (!todayRoutine && pendingQueue.length > 0 && !todaySkippedManually) {
    todayRoutine = pendingQueue[0]!.routine;
    todayIsRecovery = pendingQueue[0]!.isMissed;
  }

  if (!todayRoutine && orderedRoutines.length > 0 && !todaySkippedManually) {
    todayRoutine = orderedRoutines[0]!;
  }

  const nextFutureAssigned = days.find(
    (d) => d.isFuture && d.assignedRoutine !== null,
  );

  const completedThisWeekCount = Array.from(routineStatusMap.values()).filter(
    (s) => s.status === 'COMPLETED',
  ).length;

  return {
    weekKey,
    trainingDays,
    days,
    routineStatuses: orderedRoutines.map(
      (r) =>
        routineStatusMap.get(r.id) ?? {
          routine: r,
          letter: letterById.get(r.id) ?? 'A',
          status: 'UPCOMING',
          originalDayLabel: null,
          currentDayLabel: null,
          wasRescheduled: false,
          missedDayLabel: null,
        },
    ),
    todayRoutine,
    todayRoutineLetter: todayRoutine
      ? (letterById.get(todayRoutine.id) ?? 'A')
      : null,
    todayIsRecovery,
    missedRoutinesCount: missedEntries.length,
    missedDayLabels: missedEntries.map(
      (m) => WEEKDAYS_META[m.missedDayIdx]!.full,
    ),
    pendingRoutines: pendingQueue.map((p) => p.routine),
    completedThisWeekCount,
    plannedThisWeekCount: plannedCount,
    wasRestructured,
    todaySkippedManually,
    nextAvailableDayLabel: nextFutureAssigned?.full ?? null,
  };
}

/**
 * Construye una sesión combinada/comprimida cuando el usuario faltó y quiere
 * reestructurar 2+ rutinas pendientes en un solo entrenamiento balanceado.
 */
export function buildCombinedCatchUpBlocks(
  pendingRoutines: Routine[],
  maxExercises = 7,
): { title: string; blocks: RestructuredExerciseBlock[] } {
  const sourceRoutines = pendingRoutines.slice(0, 2);
  const seen = new Set<string>();
  const blocks: RestructuredExerciseBlock[] = [];

  // Intercalar primero los compuestos de cada rutina pendiente, luego el resto
  const sortedPools = sourceRoutines.map((r) =>
    [...r.exercises].sort((a, b) => {
      if (a.exercise.isCompound !== b.exercise.isCompound) {
        return a.exercise.isCompound ? -1 : 1;
      }
      return a.orderIndex - b.orderIndex;
    }),
  );

  let round = 0;
  while (blocks.length < maxExercises) {
    let addedInRound = false;
    for (let p = 0; p < sortedPools.length; p++) {
      const candidate = sortedPools[p]![round];
      if (!candidate) continue;
      addedInRound = true;
      if (seen.has(candidate.exerciseId)) continue;
      seen.add(candidate.exerciseId);
      blocks.push({
        exerciseId: candidate.exerciseId,
        nameEs: candidate.exercise.nameEs,
        targetMuscleEs: candidate.exercise.targetMuscleEs,
        equipmentEs: candidate.exercise.equipmentEs,
        mediaUrl: candidate.exercise.mediaUrl,
        targetSets: Math.min(3, candidate.targetSets),
        minReps: candidate.minReps,
        maxReps: candidate.maxReps,
        restSeconds: candidate.restSeconds,
        planNotes: `Sesión reestructurada · ${sourceRoutines[p]!.name}`,
      });
      if (blocks.length >= maxExercises) break;
    }
    if (!addedInRound) break;
    round++;
  }

  const label =
    sourceRoutines.length >= 2
      ? `Sesión Reestructurada (${sourceRoutines
          .map((r, i) => (r.dayNumber ? `Día ${r.dayNumber}` : `R${i + 1}`))
          .join(' + ')})`
      : 'Sesión de Recuperación';

  return { title: label, blocks };
}
