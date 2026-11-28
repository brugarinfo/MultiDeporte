import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Dumbbell,
  Edit3,
  Layers,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/features/auth/context/AuthContext';
import {
  buildCombinedCatchUpBlocks,
  WEEKDAYS_META,
} from '@/lib/adaptive-schedule';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type { Routine, WorkoutHistoryItem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AdaptiveScheduleSheet } from '../components/AdaptiveScheduleSheet';
import { RoutineGeneratorDialog } from '../components/RoutineGeneratorDialog';
import { useAdaptiveSchedule } from '../hooks/useAdaptiveSchedule';

const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: 'Nivel Principiante',
  INTERMEDIATE: 'Nivel Intermedio',
  ADVANCED: 'Nivel Avanzado',
};

export function RoutinesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [scheduleSheetOpen, setScheduleSheetOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<'all' | 'generated' | 'custom'>('all');
  const [expandedRoutineIds, setExpandedRoutineIds] = useState<
    Record<string, boolean>
  >({});
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('generar') === '1') {
      setGeneratorOpen(true);
      searchParams.delete('generar');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data: routines = [], isLoading } = useQuery({
    queryKey: ['routines'],
    queryFn: async () => {
      const res = await apiRequest<{ data: Routine[] }>('/routines');
      return res.data;
    },
  });

  const { data: recentWorkouts = [] } = useQuery({
    queryKey: ['workout-history', ''],
    queryFn: async () => {
      const res = await apiRequest<{ data: WorkoutHistoryItem[] }>(
        '/workouts?page=1&limit=30',
      );
      return res.data;
    },
    staleTime: 30_000,
  });

  const {
    schedule,
    toggleTrainingDay,
    toggleSkipToday,
    dismissMissedRoutine,
    resetWeekAdjustments,
  } = useAdaptiveSchedule({
    routines,
    history: recentWorkouts,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) =>
      apiRequest(`/routines/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['routines'] });
    },
  });

  const startWorkoutMutation = useMutation({
    mutationFn: async (routineId: string) =>
      apiRequest('/workouts/start', {
        method: 'POST',
        body: { routineId },
      }),
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['active-workout'] });
      navigate('/entrenar');
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.status === 409) {
        navigate('/entrenar');
        return;
      }
      setActionError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo iniciar la sesión.',
      );
    },
  });

  const startCombinedMutation = useMutation({
    mutationFn: async () => {
      const maxExercises = (user?.profile?.sessionDurationMin ?? 60) <= 45 ? 5 : 7;
      const combined = buildCombinedCatchUpBlocks(
        schedule.pendingRoutines,
        maxExercises,
      );
      await apiRequest('/workouts/start', {
        method: 'POST',
        body: { title: combined.title },
      });
      return combined;
    },
    onSuccess: (combined) => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['active-workout'] });
      navigate('/entrenar', {
        state: { restructuredBlocks: combined.blocks },
      });
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.status === 409) {
        const combined = buildCombinedCatchUpBlocks(schedule.pendingRoutines, 6);
        navigate('/entrenar', {
          state: { restructuredBlocks: combined.blocks },
        });
      }
    },
  });

  const statusByRoutineId = useMemo(
    () => new Map(schedule.routineStatuses.map((s) => [s.routine.id, s])),
    [schedule.routineStatuses],
  );

  const filteredRoutines = useMemo(() => {
    const ordered = schedule.routineStatuses.map((s) => s.routine);
    if (filterTab === 'generated') {
      return ordered.filter((r) => r.source === 'GENERATED');
    }
    if (filterTab === 'custom') {
      return ordered.filter((r) => r.source === 'CUSTOM');
    }
    return ordered;
  }, [filterTab, schedule.routineStatuses]);

  const weeklyStats = useMemo(() => {
    const uniqueExercises = new Set<string>();
    let totalSets = 0;
    let totalMinutes = 0;
    for (const routine of routines) {
      totalMinutes += routine.estimatedMinutes ?? 45;
      for (const item of routine.exercises) {
        uniqueExercises.add(item.exerciseId);
        totalSets += item.targetSets;
      }
    }
    return {
      totalSets,
      totalMinutes,
      uniqueExercisesCount: uniqueExercises.size,
    };
  }, [routines]);

  const daysTarget =
    schedule.plannedThisWeekCount || user?.profile?.daysPerWeek || 3;
  const doneThisWeek = Math.min(daysTarget, schedule.completedThisWeekCount);
  const weeklyPct = Math.round((doneThisWeek / Math.max(1, daysTarget)) * 100);
  const activeSplitTitle =
    routines.find((r) => r.splitName)?.splitName ??
    'Plan de Fuerza & Acondicionamiento';

  const isBusy =
    startWorkoutMutation.isPending || startCombinedMutation.isPending;

  return (
    <div className="space-y-5">
      {/* Selector superior estilo cápsula Aura Fit Pro */}
      <div className="grid grid-cols-3 gap-1 rounded-full border border-border/80 bg-secondary/75 p-1">
        {(
          [
            { id: 'all', label: 'Todas' },
            { id: 'generated', label: 'Plan Semanal' },
            { id: 'custom', label: 'Propias' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterTab(tab.id)}
            className={cn(
              'rounded-full py-2 text-xs font-semibold transition-all',
              filterTab === tab.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tarjeta de plan activo del microciclo + selector de días */}
      <Card className="space-y-4 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="gold" className="text-[10px] uppercase tracking-wider">
                Activo
              </Badge>
              {schedule.wasRestructured && (
                <Badge tone="glacier" className="text-[10px]">
                  Semana reestructurada
                </Badge>
              )}
            </div>
            <h2 className="font-display mt-2 text-lg font-extrabold leading-snug text-foreground">
              {activeSplitTitle}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-champagne" />
                {schedule.trainingDays.length}{' '}
                {schedule.trainingDays.length === 1 ? 'día' : 'días'}/semana
              </span>
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-champagne" />
                {LEVEL_LABELS[user?.profile?.experienceLevel ?? 'INTERMEDIATE']}
              </span>
            </div>
          </div>

          <Button
            size="sm"
            variant="champagne"
            onClick={() => setGeneratorOpen(true)}
            className="shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sugerir
          </Button>
        </div>

        {/* Selector rápido de días habituales de gimnasio */}
        <div className="space-y-2 rounded-2xl border border-border/60 bg-secondary/45 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
              Días de gimnasio (toca para ajustar)
            </span>
            <button
              type="button"
              onClick={() => setScheduleSheetOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-champagne hover:underline"
            >
              <CalendarClock className="h-3 w-3" />
              Reestructurar
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {WEEKDAYS_META.map((day) => {
              const active = schedule.trainingDays.includes(day.index);
              return (
                <button
                  key={day.index}
                  type="button"
                  onClick={() => toggleTrainingDay(day.index)}
                  className={cn(
                    'flex h-8 items-center justify-center rounded-xl text-[11px] font-bold transition-all active:scale-95',
                    active
                      ? 'bg-champagne text-champagne-foreground shadow-sm'
                      : 'border border-border/70 bg-card/60 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-secondary/50 p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Progreso semanal</span>
            <span className="font-numeric font-bold text-champagne">
              {doneThisWeek} de {daysTarget} días completados
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
            <div
              className="h-full rounded-full bg-gradient-to-r from-champagne/80 to-champagne transition-all duration-500"
              style={{ width: `${Math.max(8, weeklyPct)}%` }}
            />
          </div>
        </div>
      </Card>

      {actionError && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/15 px-4 py-3 text-sm font-medium text-destructive">
          {actionError}
        </div>
      )}

      {/* Encabezado de microciclo */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
            Estructura del Microciclo
          </h3>
          <Badge tone="secondary" className="font-numeric">
            {filteredRoutines.length}
          </Badge>
        </div>
        <button
          type="button"
          onClick={() => navigate('/rutinas/nueva')}
          className="inline-flex items-center gap-1 text-xs font-bold text-champagne hover:underline"
        >
          <Plus className="h-3.5 w-3.5" />
          Nueva rutina
        </button>
      </div>

      {/* Listado de rutinas A, B, C, D con estado adaptativo */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-champagne" />
        </div>
      ) : filteredRoutines.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="Aún no tienes rutinas en esta vista"
          description="Genera un split semanal adaptado a tu deporte, días y duración, o arma una rutina desde cero."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setGeneratorOpen(true)}>
                <Sparkles className="h-4 w-4" />
                Generar rutina sugerida
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate('/rutinas/nueva')}
              >
                <Plus className="h-4 w-4" />
                Crear desde cero
              </Button>
            </div>
          }
        />
      ) : (
        <div className="relative space-y-3.5">
          {/* Conexión uniforme (#15): línea vertical que une los días del microciclo */}
          {filteredRoutines.length > 1 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-10 left-[37px] top-10 w-px bg-gradient-to-b from-champagne/50 via-border to-border/40"
            />
          )}

          {filteredRoutines.map((routine, index) => {
            const weekStatus = statusByRoutineId.get(routine.id);
            const letter =
              weekStatus?.letter ?? String.fromCharCode(65 + (index % 26));
            const totalSets = routine.exercises.reduce(
              (acc, ex) => acc + ex.targetSets,
              0,
            );
            const muscleTags = Array.from(
              new Set(routine.exercises.map((e) => e.exercise.targetMuscleEs)),
            ).slice(0, 4);

            const isRecovery = weekStatus?.status === 'RECOVER_TODAY';
            const isCompleted = weekStatus?.status === 'COMPLETED';
            const isRescheduled = weekStatus?.status === 'RESCHEDULED';
            const isToday = weekStatus?.status === 'TODAY';

            // Divulgación progresiva (#7): expandido por defecto solo para la rutina activa de hoy
            const isExpanded =
              expandedRoutineIds[routine.id] ?? (isRecovery || isToday);

            return (
              <Card
                key={routine.id}
                className={cn(
                  'relative overflow-hidden p-4 transition-all',
                  isRecovery &&
                    'border-champagne/60 border-l-4 border-l-champagne',
                  isToday && 'border-champagne/40',
                )}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={cn(
                      'font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border text-base font-extrabold',
                      isCompleted
                        ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : isRecovery || isToday
                          ? 'border-champagne bg-champagne text-champagne-foreground'
                          : 'border-champagne/30 bg-champagne-soft text-champagne dark:bg-champagne/15',
                    )}
                  >
                    {isCompleted ? <Check className="h-5 w-5 stroke-[2.5]" /> : letter}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-champagne">
                          {routine.dayNumber ? `DÍA ${routine.dayNumber}` : `SESIÓN ${letter}`}
                          {weekStatus?.currentDayLabel
                            ? ` · ${weekStatus.currentDayLabel.toUpperCase()}`
                            : ''}
                        </span>

                        {isCompleted && (
                          <Badge tone="secondary" className="text-[9px] uppercase">
                            Completado
                          </Badge>
                        )}
                        {isRecovery && (
                          <Badge tone="gold" className="text-[9px] uppercase">
                            Recuperar hoy · Faltó {weekStatus?.missedDayLabel}
                          </Badge>
                        )}
                        {isRescheduled && (
                          <Badge tone="glacier" className="text-[9px] uppercase">
                            Movido de {weekStatus?.originalDayLabel} → {weekStatus?.currentDayLabel}
                          </Badge>
                        )}
                        {isToday && (
                          <Badge tone="gold" className="text-[9px] uppercase">
                            Toca hoy
                          </Badge>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/rutinas/${routine.id}/editar`)}
                          title="Editar rutina"
                          aria-label={`Editar ${routine.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              window.confirm(
                                `¿Eliminar la rutina "${routine.name}"? Tu historial previo se mantendrá intacto.`,
                              )
                            ) {
                              deleteMutation.mutate(routine.id);
                            }
                          }}
                          title="Eliminar rutina"
                          aria-label={`Eliminar ${routine.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <h4 className="font-display mt-0.5 truncate text-base font-bold text-foreground">
                      {routine.name}
                    </h4>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-champagne" />
                        {routine.estimatedMinutes ?? 45} min
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Dumbbell className="h-3.5 w-3.5 text-champagne" />
                        {routine.exercises.length} ejercicios
                      </span>
                    </div>
                  </div>
                </div>

                {/* Chips musculares */}
                {muscleTags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {muscleTags.map((muscle) => (
                      <span
                        key={muscle}
                        className="rounded-lg border border-border/70 bg-secondary/75 px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                      >
                        {muscle}
                      </span>
                    ))}
                  </div>
                )}

                {/* Divulgación progresiva (#7): lista de ejercicios desplegable para reducir carga cognitiva */}
                {routine.exercises.length > 0 && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRoutineIds((prev) => ({
                          ...prev,
                          [routine.id]: !isExpanded,
                        }))
                      }
                      className="flex w-full items-center justify-between rounded-2xl border border-border/60 bg-secondary/45 px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-champagne/40 hover:text-foreground"
                    >
                      <span>
                        {isExpanded
                          ? 'Ocultar ejercicios'
                          : `Ver ${routine.exercises.length} ejercicios del día`}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5 text-champagne" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-champagne" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 space-y-1.5 rounded-2xl border border-border/50 bg-secondary/40 p-2.5">
                        {routine.exercises.map((item, idx) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate text-foreground/90">
                              {idx + 1}. {item.exercise.nameEs}
                            </span>
                            <span className="font-numeric shrink-0 font-semibold text-muted-foreground">
                              {item.targetSets}×{item.minReps}-{item.maxReps}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Pie de tarjeta con series totales + botón Iniciar sesión */}
                <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
                  <div className="text-xs text-muted-foreground">
                    <strong className="font-numeric text-foreground">
                      {totalSets} series
                    </strong>{' '}
                    totales
                  </div>

                  <Button
                    size="sm"
                    variant={isRecovery || isToday ? 'default' : 'secondary'}
                    disabled={isBusy}
                    onClick={() => startWorkoutMutation.mutate(routine.id)}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {isRecovery ? 'Recuperar ahora' : 'Iniciar sesión'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Volumen Total Semanal */}
      {routines.length > 0 && (
        <section className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-foreground">
              Volumen Total Semanal
            </h3>
            <span className="font-numeric text-xs font-bold text-champagne">
              {weeklyStats.totalSets} Series / Sem
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Card className="flex flex-col items-center p-4 text-center">
              <div className="font-numeric flex h-12 w-12 items-center justify-center rounded-full border border-champagne/40 bg-champagne-soft text-lg font-extrabold text-champagne dark:bg-champagne/15">
                {routines.length}
              </div>
              <p className="mt-2 text-xs font-bold text-foreground">
                Rutinas Semanales
              </p>
              <p className="font-numeric mt-0.5 text-[11px] text-muted-foreground">
                ~{weeklyStats.totalMinutes} min activos
              </p>
            </Card>

            <Card className="flex flex-col items-center p-4 text-center">
              <div className="font-numeric flex h-12 w-12 items-center justify-center rounded-full border border-glacier/35 bg-sky-50 text-lg font-extrabold text-sky-700 dark:bg-glacier/15 dark:text-glacier">
                {weeklyStats.uniqueExercisesCount}
              </div>
              <p className="mt-2 text-xs font-bold text-foreground">
                Ejercicios Distintos
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Variedad balanceada
              </p>
            </Card>
          </div>
        </section>
      )}

      {/* CTA inferior crear nueva rutina */}
      <Button
        variant="outline"
        size="lg"
        className="w-full border-dashed"
        onClick={() => navigate('/rutinas/nueva')}
      >
        <Plus className="h-4 w-4 text-champagne" />
        Crear nueva rutina personalizada
      </Button>

      <RoutineGeneratorDialog
        open={generatorOpen}
        onOpenChange={setGeneratorOpen}
        onSaved={() => void queryClient.invalidateQueries({ queryKey: ['routines'] })}
      />

      <AdaptiveScheduleSheet
        open={scheduleSheetOpen}
        onOpenChange={setScheduleSheetOpen}
        schedule={schedule}
        isStarting={isBusy}
        onToggleTrainingDay={toggleTrainingDay}
        onToggleSkipToday={toggleSkipToday}
        onDismissMissedRoutine={dismissMissedRoutine}
        onResetWeek={resetWeekAdjustments}
        onStartRoutine={(routineId) => startWorkoutMutation.mutate(routineId)}
        onStartCombinedSession={() => startCombinedMutation.mutate()}
      />
    </div>
  );
}
