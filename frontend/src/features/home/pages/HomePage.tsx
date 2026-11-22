import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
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
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExerciseMedia } from '@/components/shared/ExerciseMedia';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type {
  AnalyticsSummary,
  Routine,
  WorkoutHistoryItem,
  WorkoutSession,
} from '@/lib/types';
import { cn, formatWeight } from '@/lib/utils';

const DAY_LETTERS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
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

  // Construir tira semanal (últimos 7 días terminando en hoy)
  const weekStrip = useMemo(() => {
    const trainedDateKeys = new Set(
      recentWorkouts.map((w) => {
        const d = new Date(w.startedAt);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      }),
    );

    const today = new Date();
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - idx));
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      return {
        key,
        letter: DAY_LETTERS[d.getDay()] ?? 'D',
        dayNum: d.getDate(),
        isToday: idx === 6,
        trained: trainedDateKeys.has(key),
      };
    });
  }, [recentWorkouts]);

  // Determinar la rutina sugerida para hoy (rota según entrenamientos completados)
  const featuredRoutine = useMemo(() => {
    if (routines.length === 0) return null;
    const completedCount = summary?.totalCompletedWorkouts ?? 0;
    return routines[completedCount % routines.length] ?? routines[0] ?? null;
  }, [routines, summary?.totalCompletedWorkouts]);

  const featuredLetter = useMemo(() => {
    if (!featuredRoutine) return 'A';
    const idx = routines.findIndex((r) => r.id === featuredRoutine.id);
    return String.fromCharCode(65 + (Math.max(0, idx) % 26));
  }, [featuredRoutine, routines]);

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

  return (
    <div className="space-y-6">
      {/* Tira de calendario semanal estilo Aura Fit Pro */}
      <section className="rounded-3xl border border-border/80 bg-card/85 p-3 shadow-[0_6px_24px_-6px_rgba(17,24,39,0.05)] dark:bg-card/70">
        <div className="flex items-center justify-between gap-1">
          <div className="flex min-w-[54px] flex-col items-center justify-center rounded-2xl border border-border/70 bg-secondary/80 px-2 py-2">
            <div className="flex items-center gap-0.5 text-champagne">
              <Flame className="h-3.5 w-3.5 fill-champagne" />
              <span className="font-numeric text-xs font-extrabold">
                {summary?.workoutsLast7Days ?? 0}
              </span>
            </div>
            <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
              {activeWeeks} {activeWeeks === 1 ? 'sem' : 'sems'}
            </span>
          </div>

          <div className="grid flex-1 grid-cols-7 gap-1">
            {weekStrip.map((day) => (
              <button
                key={day.key}
                type="button"
                onClick={() => navigate('/progreso')}
                className={cn(
                  'flex flex-col items-center justify-center rounded-2xl py-1.5 transition-all active:scale-95',
                  day.isToday
                    ? 'bg-champagne text-champagne-foreground shadow-[0_4px_14px_rgba(200,155,83,0.32)]'
                    : 'hover:bg-secondary/70',
                )}
              >
                <span
                  className={cn(
                    'text-[9px] font-bold uppercase tracking-wider',
                    day.isToday
                      ? 'text-champagne-foreground/90'
                      : 'text-muted-foreground',
                  )}
                >
                  {day.isToday ? 'HOY' : day.letter}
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
                      : day.trained
                        ? 'bg-glacier shadow-[0_0_6px_rgba(56,189,248,0.65)]'
                        : 'bg-transparent',
                  )}
                />
              </button>
            ))}
          </div>
        </div>
      </section>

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
            <Badge tone="gold" className="text-[10px] uppercase tracking-wider">
              Vigente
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

            {/* Acciones principales */}
            <div className="space-y-2.5 pt-1">
              <Button
                size="lg"
                className="w-full"
                disabled={startWorkoutMutation.isPending}
                onClick={() => startWorkoutMutation.mutate(featuredRoutine.id)}
              >
                {startWorkoutMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
                Iniciar entrenamiento
              </Button>
              <Button
                size="default"
                variant="secondary"
                className="w-full"
                onClick={() => navigate('/rutinas?generar=1')}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Renovar o cambiar rutina
              </Button>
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
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-glacier group-hover:translate-x-0.5 transition-transform">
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
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-champagne group-hover:translate-x-0.5 transition-transform">
              Ver mi progreso
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Card>
        </div>
      </section>
    </div>
  );
}
