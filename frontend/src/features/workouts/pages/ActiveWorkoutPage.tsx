import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Dumbbell,
  History,
  Loader2,
  Play,
  Plus,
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
import { ExercisePickerDialog } from '@/features/routines/components/ExercisePickerDialog';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type {
  ExerciseItem,
  LastPerformance,
  Routine,
  WeightUnit,
  WorkoutSession,
} from '@/lib/types';
import {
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
  const [banner, setBanner] = useState<{
    type: 'pr' | 'error';
    text: string;
  } | null>(null);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [restTotalSeconds, setRestTotalSeconds] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  // Cargar ejercicios si el usuario vino desde el selector rápido del catálogo
  useEffect(() => {
    const state = location.state as { quickExercises?: ExerciseItem[] } | null;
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

  if (loadingActive) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  // Pantalla de inicio de sesión cuando no hay entrenamiento activo
  if (!activeSession) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Entrenar en Vivo
          </h1>
          <p className="text-sm text-slate-500">
            Inicia una rutina del día o comienza una sesión libre.
          </p>
        </div>

        <Card className="border-rose-200/80 bg-gradient-to-r from-rose-50/80 to-white">
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Entrenamiento libre
              </h3>
              <p className="text-xs text-slate-500">
                Elige ejercicios sobre la marcha y registra cargas y descansos.
              </p>
            </div>
            <Button
              size="sm"
              disabled={startSessionMutation.isPending}
              onClick={() =>
                startSessionMutation.mutate({ title: 'Entrenamiento libre' })
              }
            >
              <Play className="h-4 w-4 fill-current" />
              Iniciar
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Tus rutinas listas para hoy
          </h2>
          {routines.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-center text-sm text-slate-500">
                Aún no tienes rutinas guardadas.{' '}
                <button
                  type="button"
                  onClick={() => navigate('/rutinas?generar=1')}
                  className="font-bold text-primary underline"
                >
                  Generar plan sugerido
                </button>
              </CardContent>
            </Card>
          ) : (
            routines.map((routine) => (
              <Card key={routine.id}>
                <CardContent className="flex items-center justify-between gap-3 pt-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {routine.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {routine.exercises.length} ejercicios
                      {routine.estimatedMinutes
                        ? ` · ~${routine.estimatedMinutes} min`
                        : ''}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    disabled={startSessionMutation.isPending}
                    onClick={() =>
                      startSessionMutation.mutate({ routineId: routine.id })
                    }
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Iniciar
                  </Button>
                </CardContent>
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
    <div className="space-y-4 pb-16">
      {/* Cabecera en vivo fiel al diseño moderno: reloj grande + botón coral Finalizar */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div>
          <p className="font-mono text-2xl font-extrabold tracking-tight text-slate-900">
            {formatSessionClock(elapsedSeconds)}
          </p>
          <p className="text-xs font-medium text-slate-500">
            {activeSession.title} · Vol:{' '}
            <strong className="text-slate-700">
              {formatWeight(activeSession.totalVolumeKg, preferredUnit)}
            </strong>
          </p>
        </div>

        <Button
          size="sm"
          className="h-10 rounded-full px-5 font-bold"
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
          Finalizar
        </Button>
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-sm font-semibold ${
            banner.type === 'pr'
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {banner.type === 'pr' && (
            <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Tarjetas blancas por ejercicio fieles al panel central de la referencia */}
      {exerciseBlocks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <Dumbbell className="h-8 w-8 text-primary/70" />
            <p className="text-sm text-slate-500">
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
                <div className="p-4 pb-2">
                  <div className="flex items-start gap-3">
                    <ExerciseMedia
                      mediaUrl={block.mediaUrl}
                      hasMedia
                      alt={block.nameEs}
                      className="h-12 w-12 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-extrabold text-slate-900">
                        {block.nameEs}
                      </h3>
                      <input
                        placeholder={
                          block.planNotes || 'Agrega notas aquí...'
                        }
                        value={draft.notes}
                        onChange={(e) =>
                          updateDraft(block.exerciseId, {
                            notes: e.target.value,
                          })
                        }
                        className="mt-0.5 w-full bg-transparent text-xs text-slate-400 placeholder:text-slate-400 focus:text-slate-700 focus:outline-none"
                      />
                    </div>
                    {block.targetSets && (
                      <Badge tone="secondary" className="shrink-0 text-[10px]">
                        {block.targetSets}×{block.minReps}-{block.maxReps}
                      </Badge>
                    )}
                  </div>

                  {/* Referencia discreta de la última sesión */}
                  {lastPerf && (
                    <div className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 text-xs">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <History className="h-3.5 w-3.5 text-primary" />
                        Última vez:{' '}
                        <strong className="text-slate-800">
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
                        className="font-bold text-primary hover:underline"
                      >
                        Usar
                      </button>
                    </div>
                  )}
                </div>

                {/* Grilla de series estilo app moderna: Serie | +KG | Reps | Desc. | ✓ */}
                <div className="px-4 pb-4">
                  <div className="mb-1.5 grid grid-cols-[40px_1fr_1fr_54px_38px] items-center gap-2 px-1 text-center text-[11px] font-semibold text-slate-400">
                    <span>Serie</span>
                    <span>+{preferredUnit}</span>
                    <span>Reps</span>
                    <span>Desc.</span>
                    <span />
                  </div>

                  <div className="space-y-1.5">
                    {loggedSets.map((set, idx) => {
                      const isLatestSet = idx === loggedSets.length - 1;
                      return (
                        <div
                          key={set.id}
                          className={`grid grid-cols-[40px_1fr_1fr_54px_38px] items-center gap-2 rounded-2xl px-1 py-1.5 transition-colors ${
                            isLatestSet && isRestingHere
                              ? 'bg-rose-50/90'
                              : 'bg-white'
                          }`}
                        >
                          <div className="flex h-9 items-center justify-center rounded-xl bg-slate-100 text-xs font-extrabold text-slate-700">
                            {set.setNumber}
                          </div>
                          <div className="flex h-9 items-center justify-center rounded-xl bg-slate-100 text-sm font-bold text-slate-900">
                            {set.inputWeight}
                          </div>
                          <div className="flex h-9 items-center justify-center rounded-xl bg-slate-100 text-sm font-bold text-slate-900">
                            {set.reps}
                          </div>
                          <div className="flex items-center justify-center">
                            {isLatestSet && isRestingHere ? (
                              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-primary text-xs font-extrabold text-primary">
                                {restSecondsLeft}
                              </span>
                            ) : set.isPersonalRecord ? (
                              <span
                                title="Nuevo Récord Personal"
                                className="flex h-7 items-center gap-0.5 rounded-full bg-amber-100 px-2 text-[10px] font-extrabold text-amber-700"
                              >
                                <Trophy className="h-3 w-3" />
                                PR
                              </span>
                            ) : (
                              <span className="text-xs text-slate-300">-</span>
                            )}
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
                            className="group flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-sm transition-colors hover:bg-slate-800"
                          >
                            <Check className="h-4 w-4 group-hover:hidden" />
                            <Trash2 className="hidden h-3.5 w-3.5 group-hover:block" />
                          </button>
                        </div>
                      );
                    })}

                    {/* Fila editable para la siguiente serie */}
                    <div className="grid grid-cols-[40px_1fr_1fr_54px_38px] items-center gap-2 rounded-2xl px-1 py-1.5">
                      <div className="flex h-10 items-center justify-center rounded-xl bg-slate-100 text-xs font-extrabold text-slate-500">
                        {loggedSets.length + 1}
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
                        className="h-10 w-full rounded-xl bg-slate-100 text-center text-sm font-extrabold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        placeholder="8"
                        value={draft.reps}
                        onChange={(e) =>
                          updateDraft(block.exerciseId, {
                            reps: e.target.value,
                          })
                        }
                        className="h-10 w-full rounded-xl bg-slate-100 text-center text-sm font-extrabold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          startRestTimer(block.restSeconds, block.exerciseId)
                        }
                        className="text-center text-xs font-semibold text-slate-400 hover:text-primary"
                        title="Iniciar descanso"
                      >
                        {block.restSeconds}s
                      </button>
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
                        className={`flex h-8 w-8 items-center justify-center rounded-full transition-all ${
                          canSubmitSet
                            ? 'bg-slate-200 text-slate-700 hover:bg-primary hover:text-white active:scale-95'
                            : 'bg-slate-100 text-slate-300'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {preview1Rm > 0 && (
                    <p className="mt-2 px-1 text-[11px] text-slate-400">
                      1RM estimado (Epley):{' '}
                      <strong className="text-slate-700">
                        {preview1Rm} {preferredUnit.toLowerCase()}
                      </strong>
                    </p>
                  )}

                  {/* Botón ancho gris suave "Agregar serie" (idéntico al mockup) */}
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
                    className="mt-3 flex h-10 w-full items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200/80 disabled:opacity-50"
                  >
                    Agregar serie
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Botón pill blanco "+ Agregar ejercicio" */}
      <button
        type="button"
        onClick={() => setPickerOpen(true)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white text-sm font-bold text-slate-800 shadow-sm transition-colors hover:bg-slate-50"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white">
          <Plus className="h-3.5 w-3.5" />
        </span>
        Agregar ejercicio
      </button>

      {/* Enlace coral "Descartar sesión" */}
      <div className="pt-1 text-center">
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
          className="text-xs font-bold text-primary/80 hover:text-primary"
        >
          Descartar sesión
        </button>
      </div>

      <ExercisePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(ex) => void handleAddLiveExercise(ex)}
        title="Agregar ejercicio a la sesión"
      />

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
          setRestTotalSeconds(0);
          setRestSecondsLeft(0);
          setRestingExerciseId(null);
        }}
      />
    </div>
  );
}
