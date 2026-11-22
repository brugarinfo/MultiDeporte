import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  computeAdaptiveSchedule,
  loadSchedulePreferences,
  saveSchedulePreferences,
  toLocalDateKey,
  type SchedulePreferences,
} from '@/lib/adaptive-schedule';
import type { Routine, WorkoutHistoryItem } from '@/lib/types';

export function useAdaptiveSchedule({
  routines,
  history,
}: {
  routines: Routine[];
  history: WorkoutHistoryItem[];
}) {
  const { user } = useAuth();
  const userId = user?.id;
  const fallbackDaysCount =
    user?.profile?.daysPerWeek ?? Math.max(1, routines.length || 3);

  const [prefs, setPrefs] = useState<SchedulePreferences>(() =>
    loadSchedulePreferences(userId, fallbackDaysCount),
  );

  useEffect(() => {
    setPrefs(loadSchedulePreferences(userId, fallbackDaysCount));
  }, [userId, fallbackDaysCount]);

  const updatePrefs = useCallback(
    (updater: (prev: SchedulePreferences) => SchedulePreferences) => {
      setPrefs((prev) => {
        const next = updater(prev);
        saveSchedulePreferences(userId, next);
        return next;
      });
    },
    [userId],
  );

  const schedule = useMemo(
    () => computeAdaptiveSchedule({ routines, history, prefs }),
    [routines, history, prefs],
  );

  const toggleTrainingDay = useCallback(
    (weekdayIndex: number) => {
      updatePrefs((prev) => {
        const exists = prev.trainingDays.includes(weekdayIndex);
        if (exists && prev.trainingDays.length <= 1) {
          return prev; // al menos 1 día activo
        }
        const nextDays = exists
          ? prev.trainingDays.filter((d) => d !== weekdayIndex)
          : [...prev.trainingDays, weekdayIndex].sort((a, b) => a - b);
        return { ...prev, trainingDays: nextDays };
      });
    },
    [updatePrefs],
  );

  const toggleSkipToday = useCallback(() => {
    const todayKey = toLocalDateKey(new Date());
    updatePrefs((prev) => {
      const exists = prev.skippedDates.includes(todayKey);
      const nextSkipped = exists
        ? prev.skippedDates.filter((d) => d !== todayKey)
        : [...prev.skippedDates.slice(-20), todayKey];
      return { ...prev, skippedDates: nextSkipped };
    });
  }, [updatePrefs]);

  const dismissMissedRoutine = useCallback(
    (routineId: string) => {
      const wk = schedule.weekKey;
      updatePrefs((prev) => {
        const current = prev.dismissedRoutineIdsByWeek[wk] ?? [];
        if (current.includes(routineId)) return prev;
        return {
          ...prev,
          dismissedRoutineIdsByWeek: {
            ...prev.dismissedRoutineIdsByWeek,
            [wk]: [...current, routineId],
          },
        };
      });
    },
    [schedule.weekKey, updatePrefs],
  );

  const resetWeekAdjustments = useCallback(() => {
    const wk = schedule.weekKey;
    const todayKey = toLocalDateKey(new Date());
    updatePrefs((prev) => {
      const nextDismissed = { ...prev.dismissedRoutineIdsByWeek };
      delete nextDismissed[wk];
      return {
        ...prev,
        skippedDates: prev.skippedDates.filter((d) => d !== todayKey),
        dismissedRoutineIdsByWeek: nextDismissed,
      };
    });
  }, [schedule.weekKey, updatePrefs]);

  return {
    prefs,
    schedule,
    toggleTrainingDay,
    toggleSkipToday,
    dismissMissedRoutine,
    resetWeekAdjustments,
  };
}
