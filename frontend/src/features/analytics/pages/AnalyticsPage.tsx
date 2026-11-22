import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  Loader2,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '@/app/context/ThemeContext';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/context/AuthContext';
import { apiRequest } from '@/lib/api-client';
import type {
  AnalyticsSummary,
  ExerciseProgressReport,
  PersonalRecordItem,
  WeightUnit,
  WorkoutHistoryItem,
  WorkoutSession,
} from '@/lib/types';
import {
  cn,
  formatDuration,
  formatFullDate,
  formatShortDate,
  formatWeight,
  fromKgToUnit,
} from '@/lib/utils';

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

function getInitialsCode(name: string): string {
  const words = name
    .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2);
  if (words.length >= 2) {
    return `${words[0]![0]}${words[1]![0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function HistorySessionCard({
  session,
  unit,
  isDeleting,
  onDelete,
}: {
  session: WorkoutHistoryItem;
  unit: WeightUnit;
  isDeleting: boolean;
  onDelete: (session: WorkoutHistoryItem) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ['workout-detail', session.id],
    queryFn: async () => {
      const res = await apiRequest<{ data: WorkoutSession }>(
        `/workouts/${session.id}`,
      );
      return res.data;
    },
    enabled: expanded,
    staleTime: 1000 * 60 * 5,
  });

  const setsByExercise = (detail?.sets ?? []).reduce<
    Array<{ exerciseId: string; nameEs: string; sets: WorkoutSession['sets'] }>
  >((acc, set) => {
    const existing = acc.find((g) => g.exerciseId === set.exerciseId);
    if (existing) {
      existing.sets.push(set);
    } else {
      acc.push({
        exerciseId: set.exerciseId,
        nameEs: set.exercise.nameEs,
        sets: [set],
      });
    }
    return acc;
  }, []);

  return (
    <Card className="overflow-hidden">
      <div className="p-4">
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex min-w-0 flex-1 items-start gap-3 text-left"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-champagne/30 bg-champagne-soft text-champagne dark:bg-champagne/15">
              <Check className="h-4 w-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h4 className="font-display truncate text-sm font-bold text-foreground">
                  {session.title}
                </h4>
                {expanded ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatFullDate(session.startedAt)} · {session.totalSets}{' '}
                {session.totalSets === 1 ? 'serie' : 'series'}
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <div className="text-right">
              <p className="font-numeric text-xs font-bold text-foreground">
                {formatDuration(session.durationSeconds)}
              </p>
              <p className="font-numeric text-xs font-bold text-champagne">
                {formatWeight(session.totalVolumeKg, unit)}
              </p>
            </div>

            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onDelete(session)}
              title="Eliminar entrenamiento del historial"
              aria-label={`Eliminar ${session.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {session.prCount > 0 && (
            <Badge tone="gold" className="text-[10px]">
              <Trophy className="h-3 w-3" />
              {session.prCount} PR
            </Badge>
          )}
          <span className="truncate text-xs text-muted-foreground">
            {session.exerciseNamesEs.slice(0, 4).join(', ')}
            {session.exerciseNamesEs.length > 4
              ? ` y ${session.exerciseNamesEs.length - 4} más`
              : ''}
          </span>
        </div>

        {expanded && (
          <div className="mt-3 space-y-2 border-t border-border/70 pt-3">
            {loadingDetail ? (
              <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-champagne" />
                Cargando detalle de series...
              </div>
            ) : setsByExercise.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Sin series registradas en esta sesión.
              </p>
            ) : (
              setsByExercise.map((group) => (
                <div
                  key={group.exerciseId}
                  className="rounded-2xl border border-border/60 bg-secondary/50 p-3"
                >
                  <p className="font-display mb-1.5 text-xs font-bold text-foreground">
                    {group.nameEs}
                  </p>
                  <div className="space-y-1">
                    {group.sets.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-xs text-muted-foreground"
                      >
                        <span>
                          Serie {s.setNumber}:{' '}
                          <strong className="font-numeric text-foreground">
                            {s.inputWeight} {s.inputUnit.toLowerCase()} × {s.reps}
                          </strong>
                        </span>
                        <span className="font-numeric flex items-center gap-1.5 text-[11px]">
                          {s.isPersonalRecord && (
                            <span className="font-bold text-champagne">PR</span>
                          )}
                          1RM ~{formatWeight(s.estimated1RmKg, unit)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

export function AnalyticsPage() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const queryClient = useQueryClient();
  const unit: WeightUnit = user?.profile?.preferredUnit ?? 'KG';
  const unitLabel = unit.toLowerCase();
  const targetDaysPerWeek = user?.profile?.daysPerWeek ?? 4;

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const [rangeDays, setRangeDays] = useState<number | undefined>(90);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('');
  const [historyMonthFilter, setHistoryMonthFilter] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const tooltipStyle = useMemo(
    () =>
      isDark
        ? {
            backgroundColor: '#191c22',
            border: '1px solid #2e3440',
            borderRadius: '14px',
            fontSize: '12px',
            color: '#e8eaf2',
            boxShadow: '0 10px 26px rgba(0,0,0,0.45)',
          }
        : {
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            fontSize: '12px',
            color: '#111827',
            boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
          },
    [isDark],
  );

  const gridStroke = isDark ? '#262b36' : '#e5e7eb';
  const axisStroke = isDark ? '#949ba8' : '#6b7280';
  const champagneBar = isDark ? '#e2b774' : '#855c14';
  const glacierStroke = isDark ? '#38bdf8' : '#0284c7';

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: async () => {
      const res = await apiRequest<{ data: AnalyticsSummary }>(
        '/analytics/summary',
      );
      return res.data;
    },
  });

  const { data: prs = [] } = useQuery({
    queryKey: ['analytics-prs'],
    queryFn: async () => {
      const res = await apiRequest<{ data: PersonalRecordItem[] }>(
        '/analytics/prs',
      );
      return res.data;
    },
  });

  const { data: history = [] } = useQuery({
    queryKey: ['workout-history', historyMonthFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ page: '1', limit: '30' });
      if (historyMonthFilter) params.set('month', historyMonthFilter);
      const res = await apiRequest<{ data: WorkoutHistoryItem[] }>(
        `/workouts?${params.toString()}`,
      );
      return res.data;
    },
  });

  const { data: selectedMonthHistory = [] } = useQuery({
    queryKey: ['workout-history-month', selectedMonthKey],
    queryFn: async () => {
      const res = await apiRequest<{ data: WorkoutHistoryItem[] }>(
        `/workouts?page=1&limit=30&month=${selectedMonthKey}`,
      );
      return res.data;
    },
    enabled: Boolean(selectedMonthKey),
  });

  const deleteWorkoutMutation = useMutation({
    mutationFn: async (sessionId: string) =>
      apiRequest<{ message: string }>(`/workouts/${sessionId}`, {
        method: 'DELETE',
      }),
    onSuccess: (res) => {
      setFeedback(res.message);
      void queryClient.invalidateQueries({ queryKey: ['analytics-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics-prs'] });
      void queryClient.invalidateQueries({ queryKey: ['workout-history'] });
      void queryClient.invalidateQueries({ queryKey: ['workout-history-month'] });
      void queryClient.invalidateQueries({ queryKey: ['exercise-progress'] });
    },
  });

  const handleDeleteSession = (session: WorkoutHistoryItem) => {
    if (
      window.confirm(
        `¿Eliminar el entrenamiento "${session.title}" del historial? Tus gráficos y récords personales se recalcularán automáticamente.`,
      )
    ) {
      setFeedback(null);
      deleteWorkoutMutation.mutate(session.id);
    }
  };

  useEffect(() => {
    const months = summary?.monthlyProgress ?? [];
    if (!selectedMonthKey && months.length > 0) {
      setSelectedMonthKey(months[months.length - 1]!.monthKey);
    }
  }, [selectedMonthKey, summary?.monthlyProgress]);

  useEffect(() => {
    const trained = summary?.trainedExercises ?? [];
    if (trained.length === 0) {
      setSelectedExerciseId('');
      return;
    }
    if (!trained.some((e) => e.exerciseId === selectedExerciseId)) {
      setSelectedExerciseId(trained[0]!.exerciseId);
    }
  }, [selectedExerciseId, summary?.trainedExercises]);

  const { data: progress, isLoading: loadingProgress } = useQuery({
    queryKey: ['exercise-progress', selectedExerciseId, rangeDays],
    queryFn: async () => {
      const query = rangeDays ? `?days=${rangeDays}` : '';
      const res = await apiRequest<{ data: ExerciseProgressReport }>(
        `/analytics/exercises/${selectedExerciseId}/progress${query}`,
      );
      return res.data;
    },
    enabled: Boolean(selectedExerciseId),
  });

  // Días entrenados de la semana actual (L-D)
  const currentWeekChecks = useMemo(() => {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0=Dom, 1=Lun...
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(now.getDate() + mondayOffset);

    const trainedKeys = new Set(
      history.map((w) => {
        const d = new Date(w.startedAt);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      }),
    );

    const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

    return WEEKDAY_LABELS.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      return {
        label,
        key,
        trained: trainedKeys.has(key),
        isToday: key === todayKey,
      };
    });
  }, [history]);

  const monthsList = summary?.monthlyProgress ?? [];
  const activeMonthIndex = monthsList.findIndex(
    (m) => m.monthKey === selectedMonthKey,
  );
  const activeMonth =
    activeMonthIndex >= 0
      ? monthsList[activeMonthIndex]
      : monthsList[monthsList.length - 1];

  const monthlyChartData = monthsList.map((m) => ({
    mes: m.shortLabelEs,
    volumen: fromKgToUnit(m.totalVolumeKg, unit),
    sesiones: m.sessionsCount,
  }));

  const chartData = (progress?.points ?? []).map((pt) => ({
    fecha: formatShortDate(pt.completedAt),
    pesoMax: fromKgToUnit(pt.maxWeightKg, unit),
    epley1Rm: fromKgToUnit(pt.estimated1RmKg, unit),
    volumen: fromKgToUnit(pt.totalVolumeKg, unit),
  }));

  const trainedThisWeek = currentWeekChecks.filter((d) => d.trained).length;
  const weeklyGoalPct = Math.min(
    100,
    Math.round((trainedThisWeek / Math.max(1, targetDaysPerWeek)) * 100),
  );

  const totalDurationSeconds = monthsList.reduce(
    (acc, m) => acc + m.totalDurationSeconds,
    0,
  );
  const totalHours = (totalDurationSeconds / 3600).toFixed(1);
  const avgSessionMin =
    (summary?.totalCompletedWorkouts ?? 0) > 0
      ? Math.round(
          totalDurationSeconds / 60 / Math.max(1, summary?.totalCompletedWorkouts ?? 1),
        )
      : 0;

  if (loadingSummary) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-champagne" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {feedback && (
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Tarjeta de Racha Semanal estilo Aura Fit Pro */}
      <Card className="space-y-3.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-champagne-soft text-champagne dark:bg-champagne/15">
              <Flame className="h-5 w-5 fill-champagne" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-champagne">
                Consistencia Semanal
              </p>
              <p className="font-display text-lg font-extrabold text-foreground">
                {summary?.workoutsLast30Days ?? 0}{' '}
                {(summary?.workoutsLast30Days ?? 0) === 1 ? 'sesión' : 'sesiones'}{' '}
                en 30 días
              </p>
            </div>
          </div>

          <Badge tone="gold" className="font-numeric">
            <Zap className="h-3 w-3" />
            {weeklyGoalPct}% Meta
          </Badge>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Esta semana:{' '}
            <strong className="font-numeric text-foreground">
              {trainedThisWeek}/{targetDaysPerWeek} días activos
            </strong>
          </span>
          <span className="font-numeric font-bold text-champagne">
            {summary?.totalPersonalRecords ?? 0} PRs totales
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center">
          {currentWeekChecks.map((day) => (
            <div key={day.key} className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  'text-[10px] font-bold',
                  day.isToday ? 'text-champagne' : 'text-muted-foreground',
                )}
              >
                {day.label}
              </span>
              <div
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-xl border transition-all',
                  day.trained
                    ? 'border-champagne bg-champagne text-champagne-foreground shadow-sm'
                    : day.isToday
                      ? 'border-champagne/60 bg-champagne-soft/60 text-champagne dark:bg-champagne/15'
                      : 'border-border/70 bg-secondary/60 text-muted-foreground/40',
                )}
              >
                <Check className="h-4 w-4 stroke-[2.5]" />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* KPIs principales 2 columnas (Volumen Total + Tiempo Entrenado) */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
              Volumen Total
            </span>
            <Dumbbell className="h-4 w-4 text-champagne" />
          </div>
          <p className="font-numeric mt-2 text-2xl font-extrabold tracking-tight text-foreground">
            {fromKgToUnit(summary?.totalVolumeKg ?? 0, unit).toLocaleString(
              'es-ES',
            )}
            <span className="ml-1 text-xs font-semibold text-muted-foreground">
              {unitLabel}
            </span>
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-secondary/80 px-2.5 py-0.5 text-[11px] font-semibold text-champagne">
            <TrendingUp className="h-3 w-3" />
            {summary?.totalSetsLogged ?? 0} series
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
              Tiempo Entrenado
            </span>
            <Clock className="h-4 w-4 text-glacier" />
          </div>
          <p className="font-numeric mt-2 text-2xl font-extrabold tracking-tight text-foreground">
            {totalHours}
            <span className="ml-1 text-xs font-semibold text-muted-foreground">
              hrs
            </span>
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            <strong className="font-numeric text-foreground">
              {summary?.totalCompletedWorkouts ?? 0} sesiones
            </strong>{' '}
            · {avgSessionMin} min/prom.
          </p>
        </Card>
      </div>

      {/* Pestañas analíticas */}
      <Tabs defaultValue="mensual">
        <TabsList>
          <TabsTrigger value="mensual">Mes a mes</TabsTrigger>
          <TabsTrigger value="evolucion">Ejercicios</TabsTrigger>
          <TabsTrigger value="prs">PRs ({prs.length})</TabsTrigger>
          <TabsTrigger value="historial">Historial</TabsTrigger>
        </TabsList>

        {/* TAB 1: PROGRESO MES A MES */}
        <TabsContent value="mensual" className="space-y-4">
          {activeMonth && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={activeMonthIndex <= 0}
                    onClick={() => {
                      const prev = monthsList[activeMonthIndex - 1];
                      if (prev) setSelectedMonthKey(prev.monthKey);
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-secondary text-foreground transition-colors hover:border-champagne/40 disabled:opacity-35"
                    aria-label="Mes anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <div className="text-center">
                    <CardTitle className="text-base">
                      {activeMonth.fullLabelEs}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Resumen mensual de rendimiento
                    </CardDescription>
                  </div>

                  <button
                    type="button"
                    disabled={activeMonthIndex >= monthsList.length - 1}
                    onClick={() => {
                      const next = monthsList[activeMonthIndex + 1];
                      if (next) setSelectedMonthKey(next.monthKey);
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-secondary text-foreground transition-colors hover:border-champagne/40 disabled:opacity-35"
                    aria-label="Mes siguiente"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                  {monthsList.map((m) => (
                    <button
                      key={m.monthKey}
                      type="button"
                      onClick={() => setSelectedMonthKey(m.monthKey)}
                      className={cn(
                        'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all',
                        m.monthKey === activeMonth.monthKey
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'border border-border/70 bg-secondary/70 text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {m.shortLabelEs}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-2xl border border-border/60 bg-secondary/50 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Sesiones
                    </p>
                    <p className="font-numeric mt-1 text-xl font-extrabold text-foreground">
                      {activeMonth.sessionsCount}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border/60 bg-secondary/50 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Volumen
                    </p>
                    <p className="font-numeric mt-1 text-lg font-extrabold text-foreground">
                      {formatWeight(activeMonth.totalVolumeKg, unit)}
                    </p>
                    {activeMonth.deltaVolumePct !== null && (
                      <span
                        className={cn(
                          'mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-bold',
                          activeMonth.deltaVolumePct >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-destructive',
                        )}
                      >
                        {activeMonth.deltaVolumePct >= 0 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        {activeMonth.deltaVolumePct >= 0 ? '+' : ''}
                        {activeMonth.deltaVolumePct}% vs ant.
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl border border-border/60 bg-secondary/50 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Series / PRs
                    </p>
                    <p className="font-numeric mt-1 text-lg font-extrabold text-foreground">
                      {activeMonth.totalSets}{' '}
                      <span className="text-xs font-bold text-champagne">
                        · {activeMonth.prCount} PR
                      </span>
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border/60 bg-secondary/50 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Tiempo
                    </p>
                    <p className="font-numeric mt-1 text-lg font-extrabold text-foreground">
                      {formatDuration(activeMonth.totalDurationSeconds)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {monthlyChartData.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <BarChart3 className="h-4 w-4 text-champagne" />
                  Volumen levantado mes a mes ({unitLabel})
                </CardTitle>
                <CardDescription className="text-xs">
                  Compara tu carga total acumulada en cada mes
                </CardDescription>
              </CardHeader>
              <CardContent className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="mes" stroke={axisStroke} fontSize={11} />
                    <YAxis stroke={axisStroke} fontSize={11} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar
                      dataKey="volumen"
                      name={`Volumen (${unitLabel})`}
                      fill={champagneBar}
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2.5">
            <h3 className="px-1 text-xs font-bold uppercase tracking-[0.09em] text-muted-foreground">
              Sesiones en {activeMonth?.fullLabelEs ?? 'este mes'} (
              {selectedMonthHistory.length})
            </h3>
            {selectedMonthHistory.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-6 w-6" />}
                title="Sin entrenamientos en este mes"
                description="Selecciona otro mes o completa una nueva sesión para ver tus registros aquí."
              />
            ) : (
              selectedMonthHistory.map((session) => (
                <HistorySessionCard
                  key={session.id}
                  session={session}
                  unit={unit}
                  isDeleting={deleteWorkoutMutation.isPending}
                  onDelete={handleDeleteSession}
                />
              ))
            )}
          </div>
        </TabsContent>

        {/* TAB 2: EVOLUCIÓN POR EJERCICIO */}
        <TabsContent value="evolucion" className="space-y-4">
          {(summary?.trainedExercises.length ?? 0) === 0 ? (
            <EmptyState
              icon={<TrendingUp className="h-6 w-6" />}
              title="Sin datos de evolución todavía"
              description="Completa tu primer entrenamiento para ver la evolución de peso máximo, volumen y 1RM estimado."
            />
          ) : (
            <div className="space-y-4">
              <Card>
                <CardContent className="space-y-3 pt-4">
                  <select
                    aria-label="Seleccionar ejercicio"
                    value={selectedExerciseId}
                    onChange={(e) => setSelectedExerciseId(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-border bg-secondary/70 px-3.5 text-sm font-semibold text-foreground focus:border-champagne/60 focus:outline-none"
                  >
                    {summary?.trainedExercises.map((ex) => (
                      <option key={ex.exerciseId} value={ex.exerciseId}>
                        {ex.nameEs} ({ex.sessionsCount}{' '}
                        {ex.sessionsCount === 1 ? 'sesión' : 'sesiones'})
                      </option>
                    ))}
                  </select>

                  <div className="flex gap-1.5">
                    {[
                      { label: '30d', days: 30 },
                      { label: '90d', days: 90 },
                      { label: '180d', days: 180 },
                      { label: 'Todo', days: undefined },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setRangeDays(opt.days)}
                        className={cn(
                          'flex-1 rounded-full py-1.5 text-xs font-bold transition-colors',
                          rangeDays === opt.days
                            ? 'bg-primary text-primary-foreground'
                            : 'border border-border/70 bg-secondary/70 text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {progress && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {progress.personalRecords.maxWeightKg !== null && (
                        <Badge tone="gold">
                          PR Peso:{' '}
                          {formatWeight(
                            progress.personalRecords.maxWeightKg,
                            unit,
                          )}
                        </Badge>
                      )}
                      {progress.personalRecords.estimated1RmKg !== null && (
                        <Badge tone="glacier">
                          PR 1RM:{' '}
                          {formatWeight(
                            progress.personalRecords.estimated1RmKg,
                            unit,
                          )}
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {loadingProgress ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-champagne" />
                </div>
              ) : chartData.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No hay sesiones completadas para este ejercicio en el período elegido.
                </p>
              ) : (
                <>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">
                        Peso máximo ({unitLabel})
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Carga máxima levantada por sesión
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                          <XAxis dataKey="fecha" stroke={axisStroke} fontSize={11} />
                          <YAxis stroke={axisStroke} fontSize={11} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Line
                            type="monotone"
                            dataKey="pesoMax"
                            name={`Peso máx (${unitLabel})`}
                            stroke={champagneBar}
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: champagneBar }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">
                        1RM estimado · Fórmula de Epley ({unitLabel})
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Proyección de fuerza máxima por sesión
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                          <XAxis dataKey="fecha" stroke={axisStroke} fontSize={11} />
                          <YAxis stroke={axisStroke} fontSize={11} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Area
                            type="monotone"
                            dataKey="epley1Rm"
                            name={`1RM Epley (${unitLabel})`}
                            stroke={glacierStroke}
                            fill={glacierStroke}
                            fillOpacity={0.16}
                            strokeWidth={2.5}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">
                        Volumen total del ejercicio ({unitLabel})
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Suma de series × repeticiones × peso
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                          <XAxis dataKey="fecha" stroke={axisStroke} fontSize={11} />
                          <YAxis stroke={axisStroke} fontSize={11} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Bar
                            dataKey="volumen"
                            name={`Volumen (${unitLabel})`}
                            fill={champagneBar}
                            radius={[8, 8, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          )}
        </TabsContent>

        {/* TAB 3: MARCAS PERSONALES (PRs) */}
        <TabsContent value="prs" className="space-y-3">
          {prs.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-6 w-6" />}
              title="Tus récords aparecerán aquí"
              description="Cada vez que superes tu peso máximo o tu 1RM estimado, lo guardaremos automáticamente."
            />
          ) : (
            prs.map((pr, index) => (
              <Card
                key={pr.id}
                className={cn(
                  'overflow-hidden p-4',
                  index === 0 &&
                    'border-champagne/50 border-l-4 border-l-champagne',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-champagne/30 bg-champagne-soft text-xs font-extrabold text-champagne dark:bg-champagne/15">
                      {getInitialsCode(pr.exerciseNameEs)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-display truncate text-sm font-bold text-foreground">
                          {pr.exerciseNameEs}
                        </p>
                        {index === 0 && (
                          <Badge tone="gold" className="text-[9px] uppercase">
                            Nuevo Récord
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {pr.recordLabelEs}
                        {pr.reps ? ` · ${pr.reps} reps` : ''} ·{' '}
                        {formatShortDate(pr.achievedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-numeric text-base font-extrabold text-foreground">
                      {formatWeight(pr.valueKg, unit)}
                    </p>
                    <p className="text-[10px] font-semibold text-champagne">
                      {pr.targetMuscleEs}
                    </p>
                  </div>
                </div>
              </Card>
            ))
          )}
        </TabsContent>

        {/* TAB 4: HISTORIAL COMPLETO */}
        <TabsContent value="historial" className="space-y-3">
          {monthsList.length > 0 && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setHistoryMonthFilter('')}
                className={cn(
                  'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all',
                  historyMonthFilter === ''
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'border border-border/70 bg-secondary/70 text-muted-foreground hover:text-foreground',
                )}
              >
                Todos los meses
              </button>
              {monthsList.map((m) => (
                <button
                  key={m.monthKey}
                  type="button"
                  onClick={() => setHistoryMonthFilter(m.monthKey)}
                  className={cn(
                    'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all',
                    historyMonthFilter === m.monthKey
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'border border-border/70 bg-secondary/70 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {m.shortLabelEs} ({m.sessionsCount})
                </button>
              ))}
            </div>
          )}

          {history.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-6 w-6" />}
              title="Sin entrenamientos registrados"
              description="Cuando finalices tu primera sesión en vivo la verás aquí."
            />
          ) : (
            history.map((session) => (
              <HistorySessionCard
                key={session.id}
                session={session}
                unit={unit}
                isDeleting={deleteWorkoutMutation.isPending}
                onDelete={handleDeleteSession}
              />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
