import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Loader2,
  Play,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExerciseMedia } from '@/components/shared/ExerciseMedia';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/features/auth/context/AuthContext';
import { AdaptiveScheduleSheet } from '@/features/routines/components/AdaptiveScheduleSheet';
import { useAdaptiveSchedule } from '@/features/routines/hooks/useAdaptiveSchedule';
import { buildCombinedCatchUpBlocks } from '@/lib/adaptive-schedule';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type {
  AnalyticsSummary,
  Routine,
  WorkoutHistoryItem,
  WorkoutSession,
} from '@/lib/types';
import { cn, formatWeight } from '@/lib/utils';

const MONTH_NAMES = [
  'ENERO',
  'FEBRERO',
  'MARZO',
  'ABRIL',
  'MAYO',
  'JUNIO',
  'JULIO',
  'AGOSTO',
  'SEPTIEMBRE',
  'OCTUBRE',
  'NOVIEMBRE',
  'DICIEMBRE',
];

function RingMetric({
  value,
  max,
  colorClass,
}: {
  value: number;
  max: number;
  colorClass: string;
}) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  const dashOffset = circumference * (1 - Math.max(0.06, ratio));

  return (
    <div className="relative flex h-24 w-24 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 84 84">
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6.5"
          className="text-secondary dark:text-surface-elevated"
        />
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={cn('transition-all duration-700', colorClass)}
        />
      </svg>
      <span className="font-numeric absolute text-2xl font-extrabold text-foreground">
        {value}
      </span>
    </div>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const unit = user?.profile?.preferredUnit ?? 'KG';
  const targetDaysPerWeek = user?.profile?.daysPerWeek ?? 4;

  const [scheduleSheetOpen, setScheduleSheetOpen] = useState(false);

  const { data: activeWorkout } = useQuery({
    queryKey: ['active-workout'],
    queryFn: async () => {
      const res = await apiRequest<{ data: WorkoutSession | null }>(
        '/workouts/active',
      );
      return res.data;
    },
  });

  const { data: routines = [], isLoading: loadingRoutines } = useQuery({
    queryKey: ['routines'],
    queryFn: async () => {
      const res = await apiRequest<{ data: Routine[] }>('/routines');
      return res.data;
    },
  });

  const { data: summary } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: async () => {
      const res = await apiRequest<{ data: AnalyticsSummary }>(
        '/analytics/summary',
      );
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

  const startWorkoutMutation = useMutation({
    mutationFn: async (routineId: string) =>
      apiRequest('/workouts/start', {
        method: 'POST',
        body: { routineId },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['active-workout'] });
      navigate('/entrenar');
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.status === 409) {
        navigate('/entrenar');
      }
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

  const featuredRoutine = schedule.todayRoutine;
  const featuredLetter = schedule.todayRoutineLetter ?? 'A';

  const now = new Date();
  const currentMonthLabel = `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
  const monthlyGoalSessions = Math.max(4, targetDaysPerWeek * 4);
  const completedLast30 = summary?.workoutsLast30Days ?? 0;
  const cycleTarget = Math.max(1, targetDaysPerWeek * 3);
  const cycleDone = Math.min(cycleTarget, summary?.workoutsLast30Days ?? 0);
  const cyclePct = Math.round((cycleDone / cycleTarget) * 100);
  const activeWeeks = Math.max(
    1,
    Math.ceil((summary?.workoutsLast30Days ?? 0) / Math.max(1, targetDaysPerWeek)),
  );

  const latestMonth =
    summary?.monthlyProgress && summary.monthlyProgress.length > 0
      ? summary.monthlyProgress[summary.monthlyProgress.length - 1]
      : null;

  const isBusy =
    startWorkoutMutation.isPending || startCombinedMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Tira de calendario semanal adaptativa (L-D) */}
      <section className="rounded-3xl border border-border/80 bg-card/85 p-3 shadow-[0_6px_24px_-6px_rgba(17,24,39,0.05)] dark:bg-card/70">
        <div className="flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={() => setScheduleSheetOpen(true)}
            title="Configurar días y reprogramación"
            className="flex min-w-[54px] flex-col items-center justify-center rounded-2xl border border-border/70 bg-secondary/80 px-2 py-2 transition-colors hover:border-champagne/40"
          >
            <div className="flex items-center gap-0.5 text-champagne">
              <Flame className="h-3.5 w-3.5 fill-champagne" />
              <span className="font-numeric text-xs font-extrabold">
                {schedule.completedThisWeekCount}/{schedule.plannedThisWeekCount || targetDaysPerWeek}
              </span>
            </div>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
              {activeWeeks} {activeWeeks === 1 ? 'sem' : 'sems'}
            </span>
          </button>

          <div className="relative grid flex-1 grid-cols-7 gap-1">
            {/* Conexión uniforme (#15): pista horizontal sutil que enlaza los días del microciclo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[9px] left-4 right-4 h-px bg-border/80"
            />
            {schedule.days.map((day) => (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setScheduleSheetOpen(true)}
                className={cn(
                  'relative z-10 flex flex-col items-center justify-center rounded-2xl py-1.5 transition-all active:scale-95',
                  day.isToday
                    ? 'bg-champagne text-champagne-foreground shadow-[0_4px_14px_rgba(200,155,83,0.32)]'
                    : day.status === 'MISSED'
                      ? 'bg-amber-500/10 hover:bg-amber-500/20'
                      : 'hover:bg-secondary/70',
                )}
              >
                <span
                  className={cn(
                    'text-[9px] font-bold uppercase tracking-wider',
                    day.isToday
                      ? 'text-champagne-foreground/90'
                      : day.status === 'MISSED'
                        ? 'text-amber-500'
                        : 'text-muted-foreground',
                  )}
                >
                  {day.isToday ? 'HOY' : day.short}
                </span>
                <span
                  className={cn(
                    'font-numeric mt-0.5 text-sm font-bold',
                    day.isToday ? 'text-champagne-foreground' : 'text-foreground',
                  )}
                >
                  {day.dayNum}
                </span>
                <span
                  className={cn(
                    'mt-1 h-1.5 w-1.5 rounded-full',
                    day.isToday
                      ? 'bg-champagne-foreground'
                      : day.status === 'COMPLETED'
                        ? 'bg-glacier shadow-[0_0_6px_rgba(56,189,248,0.65)]'
                        : day.status === 'MISSED'
                          ? 'bg-amber-500'
                          : day.status === 'RESCHEDULED'
                            ? 'bg-glacier/80 ring-2 ring-glacier/30'
                            : day.status === 'UPCOMING'
                              ? 'bg-champagne/60'
                              : 'bg-transparent',
                  )}
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Aviso adaptativo si faltaste algún día esta semana */}
      {routines.length > 0 && schedule.missedRoutinesCount > 0 && !activeWorkout && (
        <Card className="border-champagne/45 bg-gradient-to-r from-champagne-soft/75 via-card to-card p-3.5 dark:from-champagne/15">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-champagne text-champagne-foreground">
                <CalendarClock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-champagne">
                  Ajuste automático por día faltado
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-foreground">
                  {schedule.todaySkippedManually ? (
                    <>
                      Reprogramamos tu sesión de hoy para el{' '}
                      <strong>{schedule.nextAvailableDayLabel ?? 'próximo día libre'}</strong>.
                    </>
                  ) : (
                    <>
                      Faltaste el <strong>{schedule.missedDayLabels[0]}</strong>. Hoy te mostramos esa rutina (
                      <strong>{featuredLetter}</strong>) y reacomodamos el resto de tu semana.
                    </>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setScheduleSheetOpen(true)}
              className="shrink-0 rounded-full border border-champagne/40 bg-card px-2.5 py-1 text-[11px] font-bold text-champagne transition-colors hover:bg-champagne hover:text-champagne-foreground"
            >
              Ajustar
            </button>
          </div>
        </Card>
      )}

      {/* Banner si hay sesión activa en curso */}
      {activeWorkout && (
        <Card className="border-emerald-500/35 bg-gradient-to-r from-emerald-500/12 via-card to-card p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Entrenamiento en curso
                </span>
              </div>
              <p className="font-display mt-1 truncate text-base font-bold text-foreground">
                {activeWorkout.title}
              </p>
              <p className="text-xs text-muted-foreground">
                {activeWorkout.sets.length}{' '}
                {activeWorkout.sets.length === 1 ? 'serie' : 'series'} ·{' '}
                {formatWeight(activeWorkout.totalVolumeKg, unit)}
              </p>
            </div>
            <Button size="sm" onClick={() => navigate('/entrenar')}>
              <Play className="h-3.5 w-3.5 fill-current" />
              Volver
            </Button>
          </div>
        </Card>
      )}

      {/* SECCIÓN 1: Mi entrenamiento */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
              Mi entrenamiento
            </h2>
            <Badge
              tone={schedule.todayIsRecovery ? 'glacier' : 'gold'}
              className="text-[10px] uppercase tracking-wider"
            >
              {schedule.todaySkippedManually
                ? 'Reprogramado'
                : schedule.todayIsRecovery
                  ? 'Recuperar hoy'
                  : 'Vigente'}
            </Badge>
          </div>
          <button
            type="button"
            onClick={() => navigate('/rutinas')}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-champagne"
          >
            Ver todos
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {loadingRoutines ? (
          <Card className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-champagne" />
          </Card>
        ) : schedule.todaySkippedManually ? (
          <Card className="space-y-4 p-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-champagne-soft text-champagne dark:bg-champagne/15">
              <CalendarClock className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Hoy marcado como descanso / reprogramado
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Tu rutina pendiente se movió automáticamente para{' '}
                <strong className="text-foreground">
                  {schedule.nextAvailableDayLabel ?? 'tu próxima ida al gimnasio'}
                </strong>
                .
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button size="default" className="flex-1" onClick={toggleSkipToday}>
                Al final sí entreno hoy
              </Button>
              <Button
                size="default"
                variant="secondary"
                className="flex-1"
                onClick={() => setScheduleSheetOpen(true)}
              >
                Ver semana reestructurada
              </Button>
            </div>
          </Card>
        ) : featuredRoutine ? (
          <Card className="space-y-4 p-4">
            <div
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/rutinas/${featuredRoutine.id}/editar`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  navigate(`/rutinas/${featuredRoutine.id}/editar`);
                }
              }}
              className="flex items-start gap-3.5 text-left"
            >
              <div className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-champagne text-lg font-extrabold text-champagne-foreground shadow-[0_4px_14px_rgba(226,183,116,0.28)]">
                {featuredLetter}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display truncate text-base font-bold text-foreground">
                    {featuredRoutine.name}
                  </h3>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-champagne" />
                    {featuredRoutine.estimatedMinutes ?? 45} min
                  </span>
                  <span className="h-1 w-1 rounded-full bg-border" />
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell className="h-3.5 w-3.5 text-champagne" />
                    {featuredRoutine.exercises.length} ejercicios
                  </span>
                  {schedule.todayIsRecovery && schedule.missedDayLabels[0] && (
                    <>
                      <span className="h-1 w-1 rounded-full bg-border" />
                      <span className="font-semibold text-glacier">
                        Pendiente del {schedule.missedDayLabels[0]}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Vista previa de los primeros 3 ejercicios */}
            {featuredRoutine.exercises.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {featuredRoutine.exercises.slice(0, 3).map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 rounded-2xl border border-border/60 bg-secondary/60 p-2"
                  >
                    <ExerciseMedia
                      mediaUrl={`${item.exercise.mediaUrl}?variant=thumb`}
                      hasMedia
                      alt={item.exercise.nameEs}
                      className="h-8 w-8 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-medium text-muted-foreground">
                        {idx + 1}. {item.exercise.nameEs}
                      </p>
                      <p className="font-numeric text-[11px] font-bold text-foreground">
                        {item.targetSets}×{item.minReps}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Progreso del ciclo */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  Progreso del ciclo:{' '}
                  <strong className="font-numeric text-foreground">
                    {cycleDone} de {cycleTarget}
                  </strong>
                </span>
                <span className="font-numeric font-bold text-champagne">
                  {cyclePct}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-secondary p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-glacier to-champagne transition-all duration-500"
                  style={{ width: `${Math.max(6, cyclePct)}%` }}
                />
              </div>
            </div>

            {/* Acciones principales (Pareto 80/20 + Paradoja del usuario activo) */}
            <div className="space-y-2 pt-1">
              <Button
                size="lg"
                className="w-full"
                disabled={isBusy}
                onClick={() => startWorkoutMutation.mutate(featuredRoutine.id)}
              >
                {startWorkoutMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
                {schedule.todayIsRecovery
                  ? 'Recuperar entrenamiento hoy'
                  : 'Iniciar entrenamiento'}
              </Button>

              {(summary?.totalCompletedWorkouts ?? 0) === 0 && (
                <p className="text-center text-[11px] text-muted-foreground">
                  Entrena en 1 toque: tus series, descansos y récords se calculan solos.
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  onClick={() => setScheduleSheetOpen(true)}
                >
                  <CalendarClock className="h-3.5 w-3.5 text-champagne" />
                  Reprogramar
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  onClick={() => navigate('/rutinas?generar=1')}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Cambiar rutina
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="space-y-4 p-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-champagne-soft text-champagne dark:bg-champagne/15">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Arma tu plan de fuerza personalizado
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Genera una división semanal adaptada a tu deporte o inicia una sesión libre.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                size="lg"
                className="flex-1"
                onClick={() => navigate('/rutinas?generar=1')}
              >
                <Sparkles className="h-4 w-4" />
                Generar rutina sugerida
              </Button>
              <Button
                size="lg"
                variant="secondary"
                className="flex-1"
                onClick={() => navigate('/entrenar')}
              >
                <Play className="h-4 w-4" />
                Sesión libre
              </Button>
            </div>
          </Card>
        )}
      </section>

      {/* SECCIÓN 2: En el último mes (anillos biométricos) */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Rendimiento mensual
            </p>
            <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
              En el último mes
            </h2>
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {currentMonthLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Card
            role="button"
            tabIndex={0}
            onClick={() => navigate('/progreso')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate('/progreso');
            }}
            className="flex flex-col items-center p-4 text-center transition-colors hover:border-champagne/40"
          >
            <RingMetric
              value={completedLast30}
              max={monthlyGoalSessions}
              colorClass="text-champagne"
            />
            <p className="mt-2.5 text-sm font-semibold text-foreground">
              Rutinas listas
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-champagne">
              <TrendingUp className="h-3.5 w-3.5" />
              {latestMonth?.deltaVolumePct != null
                ? `${latestMonth.deltaVolumePct >= 0 ? '+' : ''}${latestMonth.deltaVolumePct}% volumen`
                : `Meta: ${monthlyGoalSessions} sesiones`}
            </p>
          </Card>

          <Card
            role="button"
            tabIndex={0}
            onClick={() => navigate('/progreso')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate('/progreso');
            }}
            className="flex flex-col items-center p-4 text-center transition-colors hover:border-glacier/40"
          >
            <RingMetric
              value={summary?.totalPersonalRecords ?? 0}
              max={Math.max(6, (summary?.totalPersonalRecords ?? 0) + 2)}
              colorClass="text-glacier"
            />
            <p className="mt-2.5 text-sm font-semibold text-foreground">
              Récords (PRs)
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-glacier">
              <Zap className="h-3.5 w-3.5" />
              {summary?.totalSetsLogged ?? 0} series totales
            </p>
          </Card>
        </div>
      </section>

      {/* SECCIÓN 3: Impulsa tus resultados (accesos rápidos) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
              Impulsa tus resultados
            </h2>
            <p className="text-xs text-muted-foreground">
              Herramientas clave para tu progresión semanal
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/ejercicios')}
            className="text-xs font-bold text-champagne hover:underline"
          >
            Explorar
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Card
            role="button"
            tabIndex={0}
            onClick={() => navigate('/ejercicios')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate('/ejercicios');
            }}
            className="group relative overflow-hidden p-4 transition-all hover:border-champagne/40"
          >
            <div className="flex items-center justify-between">
              <Badge tone="gold" className="text-[10px] uppercase">
                Técnica · 1.324 GIFs
              </Badge>
              <Dumbbell className="h-4 w-4 text-champagne" />
            </div>
            <h3 className="font-display mt-3 text-base font-bold text-foreground">
              Biblioteca visual de ejercicios
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Consulta animaciones paso a paso en español por músculo y equipo o arma una sesión rápida.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-glacier transition-transform group-hover:translate-x-0.5">
              Abrir catálogo
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Card>

          <Card
            role="button"
            tabIndex={0}
            onClick={() => navigate('/progreso')}
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate('/progreso');
            }}
            className="group relative overflow-hidden p-4 transition-all hover:border-glacier/40"
          >
            <div className="flex items-center justify-between">
              <Badge tone="glacier" className="text-[10px] uppercase">
                Analítica · 1RM Epley
              </Badge>
              <Trophy className="h-4 w-4 text-glacier" />
            </div>
            <h3 className="font-display mt-3 text-base font-bold text-foreground">
              Sobrecarga progresiva mes a mes
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Revisa tu volumen mensual, récords personales automáticos y curvas de fuerza por ejercicio.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-champagne transition-transform group-hover:translate-x-0.5">
              Ver mi progreso
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Card>
        </div>
      </section>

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
