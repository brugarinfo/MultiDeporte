import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Clock,
  Dumbbell,
  History,
  Loader2,
  Play,
  PlayCircle,
  Plus,
  Square,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ExerciseMedia } from '@/components/shared/ExerciseMedia';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ExerciseDetailDialog } from '@/features/exercises/components/ExerciseDetailDialog';
import { ExercisePickerDialog } from '@/features/routines/components/ExercisePickerDialog';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type { RestructuredExerciseBlock } from '@/lib/adaptive-schedule';
import type {
  ExerciseItem,
  LastPerformance,
  Routine,
  WeightUnit,
  WorkoutSession,
} from '@/lib/types';
import {
  cn,
  estimateEpley1Rm,
  formatWeight,
  fromKgToUnit,
} from '@/lib/utils';
import { RestTimerBar } from '../components/RestTimerBar';

interface ActiveExerciseBlock {
  exerciseId: string;
  nameEs: string;
  targetMuscleEs: string;
  equipmentEs: string;
  mediaUrl: string;
  targetSets?: number;
  minReps?: number;
  maxReps?: number;
  restSeconds: number;
  planNotes?: string | null;
}

interface DraftSetForm {
  weight: string;
  reps: string;
  notes: string;
}

function formatSessionClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ActiveWorkoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const preferredUnit: WeightUnit = user?.profile?.preferredUnit ?? 'KG';

  const [extraExercises, setExtraExercises] = useState<ActiveExerciseBlock[]>(
    [],
  );
  const [extraLastPerf, setExtraLastPerf] = useState<
    Record<string, LastPerformance>
  >({});
  const [draftByExercise, setDraftByExercise] = useState<
    Record<string, DraftSetForm>
  >({});
  const [restingExerciseId, setRestingExerciseId] = useState<string | null>(
    null,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [techniqueExercise, setTechniqueExercise] =
    useState<ExerciseItem | null>(null);
  const [banner, setBanner] = useState<{
    type: 'pr' | 'error';
    text: string;
  } | null>(null);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [restTotalSeconds, setRestTotalSeconds] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  // Cargar ejercicios si el usuario vino desde el selector rápido o sesión reestructurada
  useEffect(() => {
    const state = location.state as {
      quickExercises?: ExerciseItem[];
      restructuredBlocks?: RestructuredExerciseBlock[];
    } | null;

    if (state?.restructuredBlocks && state.restructuredBlocks.length > 0) {
      setExtraExercises((prev) => {
        const existingIds = new Set(prev.map((e) => e.exerciseId));
        const toAdd = state.restructuredBlocks!.filter(
          (block) => !existingIds.has(block.exerciseId),
        );
        return [...prev, ...toAdd];
      });
      navigate('/entrenar', { replace: true, state: null });
      return;
    }

    if (state?.quickExercises && state.quickExercises.length > 0) {
      setExtraExercises((prev) => {
        const existingIds = new Set(prev.map((e) => e.exerciseId));
        const toAdd = state.quickExercises!
          .filter((ex) => !existingIds.has(ex.id))
          .map((ex) => ({
            exerciseId: ex.id,
            nameEs: ex.nameEs,
            targetMuscleEs: ex.targetMuscleEs,
            equipmentEs: ex.equipmentEs,
            mediaUrl: ex.mediaUrl,
            restSeconds: 90,
          }));
        return [...prev, ...toAdd];
      });
      navigate('/entrenar', { replace: true, state: null });
    }
  }, [location.state, navigate]);

  const { data: activeSession, isLoading: loadingActive } = useQuery({
    queryKey: ['active-workout'],
    queryFn: async () => {
      const res = await apiRequest<{ data: WorkoutSession | null }>(
        '/workouts/active',
      );
      return res.data;
    },
  });

  const { data: routines = [] } = useQuery({
    queryKey: ['routines'],
    queryFn: async () => {
      const res = await apiRequest<{ data: Routine[] }>('/routines');
      return res.data;
    },
    enabled: !activeSession,
  });

  useEffect(() => {
    if (!activeSession) {
      setElapsedSeconds(0);
      return;
    }
    const startMs = new Date(activeSession.startedAt).getTime();
    const updateClock = () =>
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    updateClock();
    const interval = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(interval);
  }, [activeSession]);

  const startRestTimer = useCallback((seconds: number, exerciseId: string) => {
    setRestingExerciseId(exerciseId);
    setRestTotalSeconds(seconds);
    setRestSecondsLeft(seconds);
    setRestRunning(true);
  }, []);

  const handleRestTick = useCallback(() => {
    setRestSecondsLeft((prev) => {
      if (prev <= 1) {
        setRestRunning(false);
        return 0;
      }
      return prev - 1;
    });
  }, []);

  const startSessionMutation = useMutation({
    mutationFn: async (payload: { routineId?: string; title?: string }) =>
      apiRequest<{ data: WorkoutSession }>('/workouts/start', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      setBanner(null);
      setExtraExercises([]);
      void queryClient.invalidateQueries({ queryKey: ['active-workout'] });
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'No se pudo iniciar la sesión.',
      });
    },
  });

  const logSetMutation = useMutation({
    mutationFn: async (payload: {
      sessionId: string;
      exerciseId: string;
      weight: number;
      reps: number;
      notes?: string;
      restSeconds: number;
    }) => {
      const res = await apiRequest<{
        message: string;
        data: { newRecords: string[] };
      }>(`/workouts/${payload.sessionId}/sets`, {
        method: 'POST',
        body: {
          exerciseId: payload.exerciseId,
          weight: payload.weight,
          unit: preferredUnit,
          reps: payload.reps,
          setType: 'WORKING',
          notes: payload.notes?.trim() || null,
        },
      });
      return {
        res,
        restSeconds: payload.restSeconds,
        exerciseId: payload.exerciseId,
      };
    },
    onSuccess: ({ res, restSeconds, exerciseId }) => {
      if (res.data.newRecords.length > 0) {
        setBanner({ type: 'pr', text: res.message });
      } else {
        setBanner(null);
      }
      startRestTimer(restSeconds, exerciseId);
      void queryClient.invalidateQueries({ queryKey: ['active-workout'] });
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Error al registrar la serie.',
      });
    },
  });

  const deleteSetMutation = useMutation({
    mutationFn: async (payload: { sessionId: string; setId: string }) =>
      apiRequest(`/workouts/${payload.sessionId}/sets/${payload.setId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['active-workout'] });
    },
  });

  const finishMutation = useMutation({
    mutationFn: async (payload: {
      sessionId: string;
      status: 'COMPLETED' | 'CANCELLED';
    }) =>
      apiRequest<{ message: string }>(`/workouts/${payload.sessionId}/finish`, {
        method: 'POST',
        body: { status: payload.status },
      }),
    onSuccess: (_res, vars) => {
      setRestRunning(false);
      setRestTotalSeconds(0);
      setRestingExerciseId(null);
      setExtraExercises([]);
      void queryClient.invalidateQueries({ queryKey: ['active-workout'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics-summary'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics-prs'] });
      void queryClient.invalidateQueries({ queryKey: ['exercise-progress'] });
      void queryClient.invalidateQueries({ queryKey: ['workout-history'] });
      void queryClient.invalidateQueries({ queryKey: ['workout-history-month'] });
      if (vars.status === 'COMPLETED') {
        navigate('/progreso');
      }
    },
  });

  const exerciseBlocks = useMemo<ActiveExerciseBlock[]>(() => {
    if (!activeSession) return [];
    const map = new Map<string, ActiveExerciseBlock>();

    for (const item of activeSession.routineExercises ?? []) {
      map.set(item.exerciseId, {
        exerciseId: item.exerciseId,
        nameEs: item.exercise.nameEs,
        targetMuscleEs: item.exercise.targetMuscleEs,
        equipmentEs: item.exercise.equipmentEs,
        mediaUrl: item.exercise.mediaUrl,
        targetSets: item.targetSets,
        minReps: item.minReps,
        maxReps: item.maxReps,
        restSeconds: item.restSeconds,
        planNotes: item.notes,
      });
    }

    for (const set of activeSession.sets) {
      if (!map.has(set.exerciseId)) {
        map.set(set.exerciseId, {
          exerciseId: set.exerciseId,
          nameEs: set.exercise.nameEs,
          targetMuscleEs: set.exercise.targetMuscleEs,
          equipmentEs: set.exercise.equipmentEs,
          mediaUrl: set.exercise.mediaUrl,
          restSeconds: 90,
        });
      }
    }

    for (const extra of extraExercises) {
      if (!map.has(extra.exerciseId)) {
        map.set(extra.exerciseId, extra);
      }
    }

    return Array.from(map.values());
  }, [activeSession, extraExercises]);

  const handleAddLiveExercise = async (exercise: ExerciseItem) => {
    setExtraExercises((prev) => {
      if (prev.some((e) => e.exerciseId === exercise.id)) return prev;
      return [
        ...prev,
        {
          exerciseId: exercise.id,
          nameEs: exercise.nameEs,
          targetMuscleEs: exercise.targetMuscleEs,
          equipmentEs: exercise.equipmentEs,
          mediaUrl: exercise.mediaUrl,
          restSeconds: 90,
        },
      ];
    });

    try {
      const res = await apiRequest<{ data: LastPerformance | null }>(
        `/workouts/exercises/${exercise.id}/last`,
      );
      if (res.data) {
        setExtraLastPerf((prev) => ({ ...prev, [exercise.id]: res.data! }));
      }
    } catch {
      // Sin historial previo
    }
  };

  const getDraft = (exerciseId: string): DraftSetForm =>
    draftByExercise[exerciseId] ?? {
      weight: '',
      reps: '',
      notes: '',
    };

  const updateDraft = (exerciseId: string, patch: Partial<DraftSetForm>) => {
    setDraftByExercise((prev) => ({
      ...prev,
      [exerciseId]: { ...getDraft(exerciseId), ...patch },
    }));
  };

  const openTechniqueModal = (block: ActiveExerciseBlock) => {
    setTechniqueExercise({
      id: block.exerciseId,
      externalId: block.exerciseId,
      source: 'local',
      name: block.nameEs,
      nameEs: block.nameEs,
      bodyPart: block.targetMuscleEs,
      bodyPartEs: block.targetMuscleEs,
      targetMuscle: block.targetMuscleEs,
      targetMuscleEs: block.targetMuscleEs,
      secondaryMuscles: [],
      secondaryMusclesEs: [],
      equipment: block.equipmentEs,
      equipmentEs: block.equipmentEs,
      hasMedia: true,
      mediaUrl: block.mediaUrl,
      instructions: [],
      instructionsEs: [],
      isCompound: false,
    });
  };

  if (loadingActive) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-champagne" />
      </div>
    );
  }

  // Pantalla de inicio de sesión cuando no hay entrenamiento activo
  if (!activeSession) {
    return (
      <div className="space-y-5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-champagne">
            Modo Entreno en Vivo
          </span>
          <h1 className="font-display mt-0.5 text-2xl font-extrabold tracking-tight text-foreground">
            Comenzar Sesión
          </h1>
          <p className="text-sm text-muted-foreground">
            Elige una de tus rutinas o inicia un entrenamiento libre con registro de cargas y descanso.
          </p>
        </div>

        <Card className="border-champagne/35 bg-gradient-to-r from-champagne-soft/70 via-card to-card p-4 dark:from-champagne/15">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-foreground">
                Entrenamiento libre
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Agrega ejercicios sobre la marcha y controla series, descansos y PRs.
              </p>
            </div>
            <Button
              size="sm"
              disabled={startSessionMutation.isPending}
              onClick={() =>
                startSessionMutation.mutate({ title: 'Entrenamiento libre' })
              }
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Iniciar
            </Button>
          </div>
        </Card>

        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-[0.09em] text-muted-foreground">
            Tus rutinas listas para hoy
          </h2>
          {routines.length === 0 ? (
            <Card className="p-6 text-center text-sm text-muted-foreground">
              Aún no tienes rutinas guardadas.{' '}
              <button
                type="button"
                onClick={() => navigate('/rutinas?generar=1')}
                className="font-bold text-champagne underline"
              >
                Generar plan sugerido
              </button>
            </Card>
          ) : (
            routines.map((routine, idx) => (
              <Card key={routine.id} className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-champagne-soft text-sm font-extrabold text-champagne dark:bg-champagne/15">
                      {String.fromCharCode(65 + (idx % 26))}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display truncate text-sm font-bold text-foreground">
                        {routine.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {routine.exercises.length} ejercicios
                        {routine.estimatedMinutes
                          ? ` · ~${routine.estimatedMinutes} min`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    disabled={startSessionMutation.isPending}
                    onClick={() =>
                      startSessionMutation.mutate({ routineId: routine.id })
                    }
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Iniciar
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    );
  }

  const lastPerfMap: Record<string, LastPerformance> = {
    ...(activeSession.lastPerformanceByExercise ?? {}),
    ...extraLastPerf,
  };

  return (
    <div className="space-y-4">
      {/* Cabecera de sesión en vivo estilo Aura Fit Pro */}
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                En vivo
              </span>
              <span className="font-numeric inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Clock className="h-3 w-3 text-champagne" />
                {formatSessionClock(elapsedSeconds)}
              </span>
            </div>

            <h1 className="font-display mt-1.5 truncate text-lg font-extrabold text-foreground">
              {activeSession.title}
            </h1>
            <p className="text-xs text-muted-foreground">
              Volumen total:{' '}
              <strong className="font-numeric text-foreground">
                {formatWeight(activeSession.totalVolumeKg, preferredUnit)}
              </strong>{' '}
              · {activeSession.sets.length}{' '}
              {activeSession.sets.length === 1 ? 'serie' : 'series'}
            </p>
          </div>

          <Button
            size="sm"
            disabled={finishMutation.isPending}
            onClick={() => {
              if (
                activeSession.sets.length === 0 &&
                !window.confirm(
                  'Aún no registraste ninguna serie. ¿Finalizar de todos modos?',
                )
              ) {
                return;
              }
              finishMutation.mutate({
                sessionId: activeSession.id,
                status: 'COMPLETED',
              });
            }}
          >
            <Square className="h-3 w-3 fill-current" />
            Terminar
          </Button>
        </div>
      </Card>

      {banner && (
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold',
            banner.type === 'pr'
              ? 'border-champagne/40 bg-champagne-soft text-champagne dark:bg-champagne/15'
              : 'border-destructive/40 bg-destructive/15 text-destructive',
          )}
        >
          {banner.type === 'pr' && (
            <Trophy className="h-4 w-4 shrink-0 text-champagne" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Bloques por ejercicio con Registro de Series de precisión */}
      {exerciseBlocks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Dumbbell className="h-8 w-8 text-champagne" />
            <p className="text-sm text-muted-foreground">
              Agrega tu primer ejercicio para empezar a registrar series.
            </p>
            <Button onClick={() => setPickerOpen(true)}>
              <Plus className="h-4 w-4" />
              Agregar ejercicio
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {exerciseBlocks.map((block) => {
            const loggedSets = activeSession.sets.filter(
              (s) => s.exerciseId === block.exerciseId,
            );
            const lastPerf = lastPerfMap[block.exerciseId];
            const draft = getDraft(block.exerciseId);
            const weightNum = Number(draft.weight);
            const repsNum = Number(draft.reps);
            const preview1Rm =
              weightNum > 0 && repsNum > 0
                ? estimateEpley1Rm(weightNum, repsNum)
                : 0;
            const isRestingHere =
              restingExerciseId === block.exerciseId && restSecondsLeft > 0;
            const canSubmitSet =
              !logSetMutation.isPending &&
              draft.reps !== '' &&
              Number(draft.reps) >= 1 &&
              draft.weight !== '' &&
              Number(draft.weight) >= 0;

            return (
              <Card key={block.exerciseId} className="overflow-hidden">
                <div className="space-y-3 p-4 pb-3">
                  {/* Cabecera del ejercicio + botón Técnica */}
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => openTechniqueModal(block)}
                      className="relative shrink-0"
                      title="Ver animación y técnica"
                    >
                      <ExerciseMedia
                        mediaUrl={`${block.mediaUrl}?variant=thumb`}
                        hasMedia
                        alt={block.nameEs}
                        className="h-14 w-14"
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="gold" className="text-[10px] uppercase">
                          {block.targetMuscleEs}
                        </Badge>
                        {block.targetSets && (
                          <Badge tone="secondary" className="font-numeric text-[10px]">
                            {block.targetSets}×{block.minReps}-{block.maxReps}
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-display mt-1 truncate text-base font-extrabold text-foreground">
                        {block.nameEs}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {block.equipmentEs} · Descanso {block.restSeconds}s
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openTechniqueModal(block)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-secondary/80 px-2.5 py-1.5 text-[11px] font-bold text-foreground transition-colors hover:border-champagne/40 hover:text-champagne"
                    >
                      <PlayCircle className="h-3.5 w-3.5 text-champagne" />
                      Técnica
                    </button>
                  </div>

                  {/* Nota rápida del ejercicio */}
                  <input
                    placeholder={
                      block.planNotes || 'Agregar nota técnica o sensación (RPE)...'
                    }
                    value={draft.notes}
                    onChange={(e) =>
                      updateDraft(block.exerciseId, { notes: e.target.value })
                    }
                    className="w-full rounded-xl border border-border/60 bg-secondary/40 px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-champagne/50 focus:outline-none"
                  />

                  {/* Referencia de última sesión */}
                  {lastPerf && (
                    <div className="flex items-center justify-between rounded-2xl border border-border/60 bg-secondary/50 px-3 py-2 text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <History className="h-3.5 w-3.5 text-champagne" />
                        Anterior:{' '}
                        <strong className="font-numeric text-foreground">
                          {formatWeight(lastPerf.bestWeightKg, preferredUnit)} ×{' '}
                          {lastPerf.bestRepsAtMaxWeight}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft(block.exerciseId, {
                            weight: String(
                              fromKgToUnit(lastPerf.bestWeightKg, preferredUnit),
                            ),
                            reps: String(lastPerf.bestRepsAtMaxWeight),
                          })
                        }
                        className="font-bold text-champagne hover:underline"
                      >
                        Usar carga
                      </button>
                    </div>
                  )}
                </div>

                {/* Tabla de Registro de Series */}
                <div className="px-4 pb-4">
                  <div className="mb-2 grid grid-cols-[44px_1fr_72px_62px_40px] items-center gap-2 px-1.5 text-center text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                    <span>Serie</span>
                    <span className="text-left">Anterior</span>
                    <span>{preferredUnit}</span>
                    <span>Reps</span>
                    <span>Listo</span>
                  </div>

                  <div className="space-y-1.5">
                    {loggedSets.map((set, idx) => {
                      const prevSet = lastPerf?.sets[idx];
                      const isLatestSet = idx === loggedSets.length - 1;
                      return (
                        <div
                          key={set.id}
                          className={cn(
                            'grid grid-cols-[44px_1fr_72px_62px_40px] items-center gap-2 rounded-2xl px-1.5 py-2 transition-colors',
                            isLatestSet && isRestingHere
                              ? 'border border-champagne/30 bg-champagne-soft/50 dark:bg-champagne/10'
                              : 'bg-secondary/40',
                          )}
                        >
                          <div className="font-numeric flex h-8 w-8 mx-auto items-center justify-center rounded-full bg-secondary text-xs font-extrabold text-foreground">
                            {set.setNumber}
                          </div>

                          <div className="min-w-0 truncate text-xs text-muted-foreground">
                            {set.isPersonalRecord ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-champagne-soft px-2 py-0.5 text-[10px] font-extrabold text-champagne dark:bg-champagne/20">
                                <Trophy className="h-3 w-3" />
                                PR
                              </span>
                            ) : prevSet ? (
                              <span className="font-numeric">
                                {prevSet.inputWeight}{' '}
                                {prevSet.inputUnit.toLowerCase()} × {prevSet.reps}
                              </span>
                            ) : (
                              <span>—</span>
                            )}
                          </div>

                          <div className="font-numeric flex h-9 items-center justify-center rounded-xl border border-border/60 bg-card text-sm font-bold text-foreground">
                            {set.inputWeight}
                          </div>
                          <div className="font-numeric flex h-9 items-center justify-center rounded-xl border border-border/60 bg-card text-sm font-bold text-foreground">
                            {set.reps}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              deleteSetMutation.mutate({
                                sessionId: activeSession.id,
                                setId: set.id,
                              })
                            }
                            title="Eliminar serie"
                            className="group mx-auto flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-600 transition-colors hover:border-destructive/40 hover:bg-destructive/15 hover:text-destructive dark:text-emerald-400"
                          >
                            <Check className="h-4 w-4 group-hover:hidden" />
                            <Trash2 className="hidden h-3.5 w-3.5 group-hover:block" />
                          </button>
                        </div>
                      );
                    })}

                    {/* Fila ACTIVA editable para la siguiente serie */}
                    <div className="grid grid-cols-[44px_1fr_72px_62px_40px] items-center gap-2 rounded-2xl border border-champagne/40 border-l-4 border-l-champagne bg-champagne-soft/40 px-1.5 py-2.5 dark:bg-champagne/10">
                      <div className="flex flex-col items-center">
                        <span className="font-numeric flex h-7 w-7 items-center justify-center rounded-full bg-champagne text-xs font-extrabold text-champagne-foreground">
                          {loggedSets.length + 1}
                        </span>
                        <span className="mt-0.5 text-[8px] font-extrabold uppercase tracking-wider text-champagne">
                          ACTIVA
                        </span>
                      </div>

                      <div className="min-w-0 truncate text-xs text-muted-foreground">
                        {lastPerf ? (
                          <span className="font-numeric">
                            {formatWeight(lastPerf.bestWeightKg, preferredUnit)} ×{' '}
                            {lastPerf.bestRepsAtMaxWeight}
                          </span>
                        ) : (
                          <span>
                            {block.minReps ? `${block.minReps}-${block.maxReps} reps` : 'Libre'}
                          </span>
                        )}
                      </div>

                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min={0}
                        placeholder="0"
                        value={draft.weight}
                        onChange={(e) =>
                          updateDraft(block.exerciseId, {
                            weight: e.target.value,
                          })
                        }
                        className="font-numeric h-10 w-full rounded-xl border border-border bg-card text-center text-sm font-extrabold text-foreground placeholder:text-muted-foreground/60 focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/25"
                      />

                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        placeholder={String(block.minReps ?? 10)}
                        value={draft.reps}
                        onChange={(e) =>
                          updateDraft(block.exerciseId, {
                            reps: e.target.value,
                          })
                        }
                        className="font-numeric h-10 w-full rounded-xl border border-border bg-card text-center text-sm font-extrabold text-foreground placeholder:text-muted-foreground/60 focus:border-champagne focus:outline-none focus:ring-2 focus:ring-champagne/25"
                      />

                      <button
                        type="button"
                        disabled={!canSubmitSet}
                        onClick={() =>
                          logSetMutation.mutate({
                            sessionId: activeSession.id,
                            exerciseId: block.exerciseId,
                            weight: Number(draft.weight),
                            reps: Number(draft.reps),
                            notes: draft.notes,
                            restSeconds: block.restSeconds,
                          })
                        }
                        title="Completar serie"
                        className={cn(
                          'mx-auto flex h-9 w-9 items-center justify-center rounded-xl transition-all',
                          canSubmitSet
                            ? 'bg-primary text-primary-foreground shadow-sm active:scale-95'
                            : 'bg-secondary text-muted-foreground/40',
                        )}
                      >
                        <Check className="h-4 w-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>

                  {preview1Rm > 0 && (
                    <p className="mt-2 px-1 text-[11px] text-muted-foreground">
                      1RM estimado (Epley):{' '}
                      <strong className="font-numeric text-champagne">
                        {preview1Rm} {preferredUnit.toLowerCase()}
                      </strong>
                    </p>
                  )}

                  {/* CTA de completar serie con descanso */}
                  <Button
                    type="button"
                    size="default"
                    className="mt-3 w-full"
                    disabled={!canSubmitSet}
                    onClick={() =>
                      logSetMutation.mutate({
                        sessionId: activeSession.id,
                        exerciseId: block.exerciseId,
                        weight: Number(draft.weight),
                        reps: Number(draft.reps),
                        notes: draft.notes,
                        restSeconds: block.restSeconds,
                      })
                    }
                  >
                    <Check className="h-4 w-4" />
                    Completar Serie {loggedSets.length + 1} · Descansar{' '}
                    {block.restSeconds}s
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Agregar ejercicio + Descartar sesión */}
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={() => setPickerOpen(true)}
      >
        <Plus className="h-4 w-4 text-champagne" />
        Agregar ejercicio a la sesión
      </Button>

      <div className="pb-2 text-center">
        <button
          type="button"
          onClick={() => {
            if (window.confirm('¿Descartar esta sesión en curso?')) {
              finishMutation.mutate({
                sessionId: activeSession.id,
                status: 'CANCELLED',
              });
            }
          }}
          className="text-xs font-bold text-destructive/80 hover:text-destructive hover:underline"
        >
          Descartar sesión en curso
        </button>
      </div>

      {/* Cronómetro flotante circular SVG */}
      <RestTimerBar
        secondsLeft={restSecondsLeft}
        totalSeconds={restTotalSeconds}
        isRunning={restRunning}
        onTick={handleRestTick}
        onAdjust={(delta) => {
          setRestSecondsLeft((prev) => Math.max(0, prev + delta));
          setRestTotalSeconds((prev) => Math.max(15, prev + delta));
        }}
        onToggle={() => setRestRunning((r) => !r)}
        onClose={() => {
          setRestRunning(false);
          setRestSecondsLeft(0);
          setRestTotalSeconds(0);
          setRestingExerciseId(null);
        }}
      />

      <ExercisePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(ex) => void handleAddLiveExercise(ex)}
        title="Agregar ejercicio a la sesión"
      />

      <ExerciseDetailDialog
        exercise={techniqueExercise}
        onClose={() => setTechniqueExercise(null)}
      />
    </div>
  );
}
