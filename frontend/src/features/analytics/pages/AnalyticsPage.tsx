import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Flame,
  Loader2,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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

const LIGHT_TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '14px',
  fontSize: '12px',
  boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
  color: '#0f172a',
};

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

  // Agrupar series por ejercicio al expandir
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
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="min-w-0 flex-1 text-left"
          >
            <CardTitle className="flex items-center gap-1.5 text-sm">
              <span className="truncate">{session.title}</span>
              {expanded ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              )}
            </CardTitle>
            <CardDescription className="text-xs">
              {formatFullDate(session.startedAt)} ·{' '}
              {formatDuration(session.durationSeconds)}
            </CardDescription>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            {session.prCount > 0 && (
              <Badge tone="gold" className="text-[10px]">
                <Trophy className="h-3 w-3" />
                {session.prCount} PR
              </Badge>
            )}
            <Badge tone="secondary" className="text-[10px]">
              {formatWeight(session.totalVolumeKg, unit)}
            </Badge>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => onDelete(session)}
              title="Eliminar entrenamiento del historial"
              aria-label={`Eliminar ${session.title}`}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-destructive disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <p className="text-xs text-muted-foreground">
          {session.totalSets} {session.totalSets === 1 ? 'serie' : 'series'} ·{' '}
          {session.exerciseNamesEs.slice(0, 4).join(', ')}
          {session.exerciseNamesEs.length > 4
            ? ` y ${session.exerciseNamesEs.length - 4} más`
            : ''}
        </p>

        {expanded && (
          <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
            {loadingDetail ? (
              <div className="flex items-center gap-2 py-2 text-xs text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                Cargando detalle de series...
              </div>
            ) : setsByExercise.length === 0 ? (
              <p className="text-xs text-slate-400">
                Sin series registradas en esta sesión.
              </p>
            ) : (
              setsByExercise.map((group) => (
                <div
                  key={group.exerciseId}
                  className="rounded-2xl bg-slate-50 p-2.5"
                >
                  <p className="mb-1.5 text-xs font-bold text-slate-800">
                    {group.nameEs}
                  </p>
                  <div className="space-y-1">
                    {group.sets.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-xs text-slate-600"
                      >
                        <span>
                          Serie {s.setNumber}:{' '}
                          <strong className="text-slate-900">
                            {s.inputWeight} {s.inputUnit.toLowerCase()} × {s.reps}
                          </strong>
                        </span>
                        <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          {s.isPersonalRecord && (
                            <span className="font-bold text-amber-600">PR</span>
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
      </CardContent>
    </Card>
  );
}

export function AnalyticsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const unit: WeightUnit = user?.profile?.preferredUnit ?? 'KG';
  const unitLabel = unit.toLowerCase();

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('');
  const [rangeDays, setRangeDays] = useState<number | undefined>(90);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('');
  const [historyMonthFilter, setHistoryMonthFilter] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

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

  if (loadingSummary) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight">
          Evolución y Estadísticas
        </h1>
        <p className="text-sm text-muted-foreground">
          Progreso mes a mes, gráficos por ejercicio, 1RM (Epley) e historial editable.
        </p>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
          {feedback}
        </div>
      )}

      {/* KPIs principales */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-primary" />
              Sesiones
            </div>
            <p className="mt-1 text-2xl font-extrabold">
              {summary?.totalCompletedWorkouts ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {summary?.workoutsLast7Days ?? 0} últimos 7 días
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Activity className="h-3.5 w-3.5 text-primary" />
              Volumen total
            </div>
            <p className="mt-1 text-xl font-extrabold">
              {fromKgToUnit(summary?.totalVolumeKg ?? 0, unit).toLocaleString(
                'es-ES',
              )}{' '}
              <span className="text-xs font-semibold text-muted-foreground">
                {unitLabel}
              </span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              {summary?.totalSetsLogged ?? 0} series registradas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              Récords (PRs)
            </div>
            <p className="mt-1 text-2xl font-extrabold text-amber-600">
              {summary?.totalPersonalRecords ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Detección automática
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              Últimos 30 días
            </div>
            <p className="mt-1 text-2xl font-extrabold">
              {summary?.workoutsLast30Days ?? 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Entrenamientos
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="mensual">
        <TabsList>
          <TabsTrigger value="mensual">Mes a mes</TabsTrigger>
          <TabsTrigger value="evolucion">Ejercicios</TabsTrigger>
          <TabsTrigger value="prs">PRs ({prs.length})</TabsTrigger>
          <TabsTrigger value="historial">Historial ({history.length})</TabsTrigger>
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
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-35"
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
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-35"
                    aria-label="Mes siguiente"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                {/* Chips rápidos de meses */}
                <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                  {monthsList.map((m) => (
                    <button
                      key={m.monthKey}
                      type="button"
                      onClick={() => setSelectedMonthKey(m.monthKey)}
                      className={cn(
                        'shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all',
                        m.monthKey === activeMonth.monthKey
                          ? 'bg-primary text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                      )}
                    >
                      {m.shortLabelEs}
                    </button>
                  ))}
                </div>

                {/* Métricas del mes seleccionado */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Sesiones
                    </p>
                    <p className="mt-0.5 text-xl font-extrabold text-slate-900">
                      {activeMonth.sessionsCount}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Volumen mensual
                    </p>
                    <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                      {formatWeight(activeMonth.totalVolumeKg, unit)}
                    </p>
                    {activeMonth.deltaVolumePct !== null && (
                      <span
                        className={cn(
                          'mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-bold',
                          activeMonth.deltaVolumePct >= 0
                            ? 'text-emerald-600'
                            : 'text-red-600',
                        )}
                      >
                        {activeMonth.deltaVolumePct >= 0 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        {activeMonth.deltaVolumePct >= 0 ? '+' : ''}
                        {activeMonth.deltaVolumePct}% vs mes ant.
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Series / PRs
                    </p>
                    <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                      {activeMonth.totalSets}{' '}
                      <span className="text-xs font-bold text-amber-600">
                        · {activeMonth.prCount} PR
                      </span>
                    </p>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                      <Clock className="h-3 w-3" />
                      Tiempo total
                    </p>
                    <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                      {formatDuration(activeMonth.totalDurationSeconds)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Gráfico comparativo mes a mes */}
          {monthlyChartData.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Volumen levantado mes a mes ({unitLabel})
                </CardTitle>
                <CardDescription className="text-xs">
                  Compara tu carga total acumulada en cada mes
                </CardDescription>
              </CardHeader>
              <CardContent className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="mes" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip contentStyle={LIGHT_TOOLTIP_STYLE} />
                    <Bar
                      dataKey="volumen"
                      name={`Volumen (${unitLabel})`}
                      fill="#f05a52"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Entrenamientos del mes seleccionado */}
          <div className="space-y-2.5">
            <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-400">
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

        {/* TAB 2: GRÁFICOS DE EVOLUCIÓN POR EJERCICIO */}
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
                    className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold text-foreground"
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
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                          rangeDays === opt.days
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-muted-foreground hover:text-foreground'
                        }`}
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
                        <Badge tone="primary">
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
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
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
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="fecha" stroke="#64748b" fontSize={11} />
                          <YAxis stroke="#64748b" fontSize={11} />
                          <Tooltip contentStyle={LIGHT_TOOLTIP_STYLE} />
                          <Line
                            type="monotone"
                            dataKey="pesoMax"
                            name={`Peso máx (${unitLabel})`}
                            stroke="#f05a52"
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: '#f05a52' }}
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
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="fecha" stroke="#64748b" fontSize={11} />
                          <YAxis stroke="#64748b" fontSize={11} />
                          <Tooltip contentStyle={LIGHT_TOOLTIP_STYLE} />
                          <Area
                            type="monotone"
                            dataKey="epley1Rm"
                            name={`1RM Epley (${unitLabel})`}
                            stroke="#0ea5e9"
                            fill="#0ea5e9"
                            fillOpacity={0.14}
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
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="fecha" stroke="#64748b" fontSize={11} />
                          <YAxis stroke="#64748b" fontSize={11} />
                          <Tooltip contentStyle={LIGHT_TOOLTIP_STYLE} />
                          <Bar
                            dataKey="volumen"
                            name={`Volumen (${unitLabel})`}
                            fill="#f59e0b"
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

        {/* TAB 3: RÉCORDS PERSONALES */}
        <TabsContent value="prs" className="space-y-2.5">
          {prs.length === 0 ? (
            <EmptyState
              icon={<Award className="h-6 w-6" />}
              title="Sin récords personales aún"
              description="Al registrar series efectivas detectaremos automáticamente tus mejores marcas de peso, 1RM y volumen."
            />
          ) : (
            prs.map((pr) => (
              <Card key={pr.id}>
                <CardContent className="flex items-center justify-between gap-3 pt-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">
                      {pr.exerciseNameEs}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {pr.recordLabelEs} · {formatFullDate(pr.achievedAt)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone="gold">
                      <Trophy className="h-3 w-3" />
                      {formatWeight(pr.valueKg, unit)}
                    </Badge>
                    {pr.reps && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {pr.reps} reps
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* TAB 4: HISTORIAL COMPLETO CON ELIMINACIÓN Y FILTRO POR MES */}
        <TabsContent value="historial" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <select
              aria-label="Filtrar historial por mes"
              value={historyMonthFilter}
              onChange={(e) => setHistoryMonthFilter(e.target.value)}
              className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
            >
              <option value="">Todos los meses</option>
              {[...monthsList].reverse().map((m) => (
                <option key={m.monthKey} value={m.monthKey}>
                  {m.fullLabelEs} ({m.sessionsCount}{' '}
                  {m.sessionsCount === 1 ? 'sesión' : 'sesiones'})
                </option>
              ))}
            </select>
          </div>

          {history.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-6 w-6" />}
              title="Tu historial está vacío"
              description="Cuando finalices un entrenamiento aparecerá aquí con opción de ver el detalle y eliminar registros."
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
