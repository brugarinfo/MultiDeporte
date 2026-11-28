import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Eye,
  Focus,
  History,
  Loader2,
  MessageSquarePlus,
  Minus,
  Play,
  PlayCircle,
  Plus,
  Sparkles,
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
import type { RestructuredExerciseBlock } from '@/lib/adaptive-schedule';
import { ApiClientError, apiRequest } from '@/lib/api-client';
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
import {
  WorkoutSummaryModal,
  type CompletedWorkoutRecap,
} from '../components/WorkoutSummaryModal';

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
  rpe: string;
}

const RPE_OPTIONS = ['7', '7.5', '8', '8.5', '9', '9.5', '10'];
const FOCUS_MODE_STORAGE_KEY = 'multideporte-workout-focus-mode';

function formatSessionClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playCelebrationChime(): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([40, 35, 80]);
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + idx * 0.08;
      osc.start(start);
      osc.stop(start + 0.22);
    });
  } catch {
    // El navegador puede restringir audio sin interacción
  }
}

export function ActiveWorkoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const preferredUnit: WeightUnit = user?.profile?.preferredUnit ?? 'KG';
  const weightStep = preferredUnit === 'KG' ? 2.5 : 5;
  const targetDurationMin = user?.profile?.sessionDurationMin ?? 60;

  const [extraExercises, setExtraExercises] = useState<ActiveExerciseBlock[]>(
    [],
  );
  const [extraLastPerf, setExtraLastPerf] = useState<
    Record<string, LastPerformance>
  >({});
  const [draftByExercise, setDraftByExercise] = useState<
    Record<string, DraftSetForm>
  >({});
  const [expandedNotesByEx, setExpandedNotesByEx] = useState<
    Record<string, boolean>
  >({});
  const [restingExerciseId, setRestingExerciseId] = useState<string | null>(
    null,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [techniqueExercise, setTechniqueExercise] =
    useState<ExerciseItem | null>(null);
  const [completedRecap, setCompletedRecap] =
    useState<CompletedWorkoutRecap | null>(null);
  const [banner, setBanner] = useState<{
    type: 'pr' | 'error';
    text: string;
  } | null>(null);

  // Carga cognitiva (#2) + Efecto por defecto (#13): Modo Enfoque (1 ejercicio a la vez) o Todos
  const [focusMode, setFocusMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(FOCUS_MODE_STORAGE_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [focusedIndex, setFocusedIndex] = useState(0);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [restTotalSeconds, setRestTotalSeconds] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  const toggleFocusMode = () => {
    setFocusMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(FOCUS_MODE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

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
      setFocusedIndex(0);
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
        playCelebrationChime();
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
      recapSnapshot?: CompletedWorkoutRecap;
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
      if (vars.status === 'COMPLETED' && vars.recapSnapshot) {
        playCelebrationChime();
        setCompletedRecap(vars.recapSnapshot);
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

  const lastPerfMap: Record<string, LastPerformance> = useMemo(
    () => ({
      ...(activeSession?.lastPerformanceByExercise ?? {}),
      ...extraLastPerf,
    }),
    [activeSession?.lastPerformanceByExercise, extraLastPerf],
  );

  // Mantener focusedIndex en rango
  useEffect(() => {
    if (exerciseBlocks.length === 0) {
      setFocusedIndex(0);
    } else if (focusedIndex >= exerciseBlocks.length) {
      setFocusedIndex(exerciseBlocks.length - 1);
    }
  }, [exerciseBlocks.length, focusedIndex]);

  // Ley de Tesler (#1) + Efecto por defecto (#13):
  // Autocompletar peso y repeticiones con la última serie de hoy o el historial previo
  // para que el atleta pueda registrar una serie con 1 solo toque.
  useEffect(() => {
    if (!activeSession || exerciseBlocks.length === 0) return;

    setDraftByExercise((prev) => {
      let changed = false;
      const next = { ...prev };

      for (const block of exerciseBlocks) {
        if (next[block.exerciseId]) continue;
        const loggedSets = activeSession.sets.filter(
          (s) => s.exerciseId === block.exerciseId,
        );
        const latestLogged = loggedSets[loggedSets.length - 1];
        const lastPerf = lastPerfMap[block.exerciseId];

        let defaultWeight = '';
        let defaultReps = String(block.minReps ?? 10);

        if (latestLogged) {
          defaultWeight = String(latestLogged.inputWeight);
          defaultReps = String(latestLogged.reps);
        } else if (lastPerf) {
          defaultWeight = String(
            fromKgToUnit(lastPerf.bestWeightKg, preferredUnit),
          );
          defaultReps = String(lastPerf.bestRepsAtMaxWeight);
        }

        next[block.exerciseId] = {
          weight: defaultWeight,
          reps: defaultReps,
          notes: '',
          rpe: '',
        };
        changed = true;
      }

      return changed ? next : prev;
    });
  }, [activeSession, exerciseBlocks, lastPerfMap, preferredUnit]);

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
    setFocusedIndex(exerciseBlocks.length);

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
      rpe: '',
    };

  const updateDraft = (exerciseId: string, patch: Partial<DraftSetForm>) => {
    setDraftByExercise((prev) => ({
      ...prev,
      [exerciseId]: { ...getDraft(exerciseId), ...patch },
    }));
  };

  const adjustNumericDraft = (
    exerciseId: string,
    field: 'weight' | 'reps',
    delta: number,
  ) => {
    const current = getDraft(exerciseId);
    const base = Number(current[field]) || 0;
    const minVal = field === 'reps' ? 1 : 0;
    const nextVal = Math.max(minVal, Math.round((base + delta) * 10) / 10);
    updateDraft(exerciseId, { [field]: String(nextVal) });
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

  const handleFinishSession = () => {
    if (!activeSession) return;
    if (
      activeSession.sets.length === 0 &&
      !window.confirm(
        'Aún no registraste ninguna serie. ¿Finalizar de todos modos?',
      )
    ) {
      return;
    }

    const uniqueExercises = new Set(activeSession.sets.map((s) => s.exerciseId));
    const prSets = activeSession.sets
      .filter((s) => s.isPersonalRecord)
      .map((s) => ({
        exerciseNameEs: s.exercise.nameEs,
        weightLabel: `${s.inputWeight} ${s.inputUnit.toLowerCase()}`,
        reps: s.reps,
      }));

    finishMutation.mutate({
      sessionId: activeSession.id,
      status: 'COMPLETED',
      recapSnapshot: {
        title: activeSession.title,
        durationSeconds: Math.max(60, elapsedSeconds),
        totalVolumeKg: activeSession.totalVolumeKg,
        totalSets: activeSession.sets.length,
        exercisesCount: uniqueExercises.size,
        prSets,
      },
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

        <WorkoutSummaryModal
          recap={completedRecap}
          unit={preferredUnit}
          onGoProgress={() => {
            setCompletedRecap(null);
            navigate('/progreso');
          }}
          onGoHome={() => {
            setCompletedRecap(null);
            navigate('/inicio');
          }}
        />
      </div>
    );
  }

  // Ley de Parkinson (#11): barra de ritmo vs tiempo objetivo de sesión
  const totalTargetSets = exerciseBlocks.reduce(
    (sum, b) => sum + (b.targetSets ?? 3),
    0,
  );
  const completedSetsCount = activeSession.sets.length;
  const targetSeconds = targetDurationMin * 60;
  const timeProgressPct = Math.min(
    100,
    Math.round((elapsedSeconds / Math.max(60, targetSeconds)) * 100),
  );
  const remainingMinutes = Math.max(
    0,
    Math.ceil((targetSeconds - elapsedSeconds) / 60),
  );

  const visibleBlocks =
    focusMode && exerciseBlocks.length > 1
      ? [exerciseBlocks[focusedIndex] ?? exerciseBlocks[0]!]
      : exerciseBlocks;

  return (
    <div className="space-y-4">
      {/* Cabecera de sesión en vivo + Ley de Parkinson (tiempo objetivo) */}
      <Card className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                En vivo
              </span>
              <span className="font-numeric inline-flex items-center gap-1 text-xs font-bold text-foreground">
                <Clock className="h-3 w-3 text-champagne" />
                {formatSessionClock(elapsedSeconds)}
              </span>
              <span className="font-numeric text-[11px] text-muted-foreground">
                / {targetDurationMin}m
              </span>
            </div>

            <h1 className="font-display mt-1.5 truncate text-lg font-extrabold text-foreground">
              {activeSession.title}
            </h1>
            <p className="text-xs text-muted-foreground">
              Volumen:{' '}
              <strong className="font-numeric text-foreground">
                {formatWeight(activeSession.totalVolumeKg, preferredUnit)}
              </strong>{' '}
              · {completedSetsCount}
              {totalTargetSets > 0 ? `/${totalTargetSets}` : ''} series
            </p>
          </div>

          <Button
            size="sm"
            disabled={finishMutation.isPending}
            onClick={handleFinishSession}
          >
            <Square className="h-3 w-3 fill-current" />
            Terminar
          </Button>
        </div>

        {/* Pista de ritmo (Ley de Parkinson) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">
              Ritmo objetivo ({targetDurationMin} min)
            </span>
            <span
              className={cn(
                'font-numeric font-bold',
                remainingMinutes > 0 ? 'text-champagne' : 'text-amber-500',
              )}
            >
              {remainingMinutes > 0
                ? `${remainingMinutes} min restantes`
                : 'Meta de tiempo alcanzada'}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                timeProgressPct >= 95
                  ? 'bg-amber-500'
                  : 'bg-gradient-to-r from-glacier to-champagne',
              )}
              style={{ width: `${Math.max(4, timeProgressPct)}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Conexión uniforme (#15) + Carga cognitiva (#2): Stepper conectado de ejercicios + Toggle Enfoque */}
      {exerciseBlocks.length > 1 && (
        <div className="space-y-2 rounded-3xl border border-border/70 bg-card/85 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
              Progreso de ejercicios ({focusedIndex + 1}/{exerciseBlocks.length})
            </span>
            <button
              type="button"
              onClick={toggleFocusMode}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/80 px-2.5 py-1 text-[11px] font-bold text-foreground transition-colors hover:border-champagne/40 hover:text-champagne"
            >
              {focusMode ? (
                <>
                  <Eye className="h-3 w-3 text-champagne" />
                  Ver todos
                </>
              ) : (
                <>
                  <Focus className="h-3 w-3 text-champagne" />
                  Modo enfoque
                </>
              )}
            </button>
          </div>

          {/* Línea de conexión uniforme entre nodos de ejercicio */}
          <div className="no-scrollbar flex items-center overflow-x-auto py-1">
            {exerciseBlocks.map((blk, idx) => {
              const setsDone = activeSession.sets.filter(
                (s) => s.exerciseId === blk.exerciseId,
              ).length;
              const isComplete =
                blk.targetSets ? setsDone >= blk.targetSets : setsDone > 0;
              const isCurrent = focusMode && idx === focusedIndex;

              return (
                <div key={blk.exerciseId} className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedIndex(idx);
                      if (!focusMode) {
                        document
                          .getElementById(`ex-card-${blk.exerciseId}`)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    }}
                    className={cn(
                      'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all',
                      isCurrent
                        ? 'border-champagne bg-champagne text-champagne-foreground shadow-sm'
                        : isComplete
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'border-border bg-secondary/70 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span className="font-numeric">
                      {isComplete ? '✓' : idx + 1}
                    </span>
                    <span className="max-w-[92px] truncate">{blk.nameEs}</span>
                  </button>
                  {idx < exerciseBlocks.length - 1 && (
                    <span
                      className={cn(
                        'mx-1 h-0.5 w-3.5 rounded-full',
                        isComplete ? 'bg-emerald-500/60' : 'bg-border',
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pico emocional de PR (#4) */}
      {banner && (
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-bold shadow-sm',
            banner.type === 'pr'
              ? 'border-champagne/60 bg-champagne-soft text-champagne dark:bg-champagne/20'
              : 'border-destructive/40 bg-destructive/15 text-destructive',
          )}
        >
          {banner.type === 'pr' && (
            <Trophy className="h-4 w-4 shrink-0 text-champagne" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Bloques por ejercicio */}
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
          {visibleBlocks.map((block) => {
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

            const showNotePanel =
              Boolean(expandedNotesByEx[block.exerciseId]) ||
              Boolean(block.planNotes) ||
              Boolean(draft.notes) ||
              Boolean(draft.rpe);

            const targetReached =
              Boolean(block.targetSets) && loggedSets.length >= block.targetSets!;

            // Reconocer vs recordar (#10) + Paradoja del usuario activo (#14):
            // sugerencia de sobrecarga progresiva en 1 toque
            const prevWeightInUnit = lastPerf
              ? fromKgToUnit(lastPerf.bestWeightKg, preferredUnit)
              : null;
            const suggestedOverloadWeight =
              prevWeightInUnit !== null
                ? Math.round((prevWeightInUnit + weightStep) * 10) / 10
                : null;

            const composedNotes = [
              draft.rpe ? `RPE ${draft.rpe}` : '',
              draft.notes.trim(),
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <Card
                key={block.exerciseId}
                id={`ex-card-${block.exerciseId}`}
                className="overflow-hidden"
              >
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
                          <Badge
                            tone={targetReached ? 'glacier' : 'secondary'}
                            className="font-numeric text-[10px]"
                          >
                            {loggedSets.length}/{block.targetSets}×{block.minReps}-
                            {block.maxReps}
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

                  {/* Reconocer en vez de recordar (#10): última marca + sobrecarga en 1 toque */}
                  {lastPerf && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/60 bg-secondary/50 px-3 py-2 text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <History className="h-3.5 w-3.5 text-champagne" />
                        Última vez:{' '}
                        <strong className="font-numeric text-foreground">
                          {formatWeight(lastPerf.bestWeightKg, preferredUnit)} ×{' '}
                          {lastPerf.bestRepsAtMaxWeight}
                        </strong>
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft(block.exerciseId, {
                              weight: String(prevWeightInUnit ?? 0),
                              reps: String(lastPerf.bestRepsAtMaxWeight),
                            })
                          }
                          className="rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-bold text-foreground hover:border-champagne/50"
                        >
                          Igualar
                        </button>
                        {suggestedOverloadWeight !== null && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft(block.exerciseId, {
                                weight: String(suggestedOverloadWeight),
                                reps: String(lastPerf.bestRepsAtMaxWeight),
                              })
                            }
                            className="inline-flex items-center gap-0.5 rounded-full border border-champagne/40 bg-champagne-soft px-2.5 py-0.5 text-[11px] font-bold text-champagne dark:bg-champagne/20"
                          >
                            <Sparkles className="h-2.5 w-2.5" />+{weightStep}{' '}
                            {preferredUnit.toLowerCase()}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Tabla de Registro de Series */}
                <div className="px-4 pb-4">
                  <div className="mb-2 grid grid-cols-[44px_1fr_76px_64px_40px] items-center gap-2 px-1.5 text-center text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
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
                            'grid grid-cols-[44px_1fr_76px_64px_40px] items-center gap-2 rounded-2xl px-1.5 py-2 transition-colors',
                            isLatestSet && isRestingHere
                              ? 'border border-champagne/30 bg-champagne-soft/50 dark:bg-champagne/10'
                              : 'bg-secondary/40',
                          )}
                        >
                          <div className="font-numeric mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-extrabold text-foreground">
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

                    {/* Región común (#12) + Ley de proximidad (#3): Fila ACTIVA + micro-steppers */}
                    <div className="space-y-2.5 rounded-2xl border border-champagne/40 border-l-4 border-l-champagne bg-champagne-soft/40 p-2.5 dark:bg-champagne/10">
                      <div className="grid grid-cols-[44px_1fr_76px_64px_40px] items-center gap-2">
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
                              {block.minReps
                                ? `${block.minReps}-${block.maxReps} reps`
                                : 'Libre'}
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
                              notes: composedNotes,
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

                      {/* Ley de proximidad (#3): ajuste rápido sin teclado numérico */}
                      <div className="flex items-center justify-between gap-2 border-t border-champagne/20 pt-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              adjustNumericDraft(block.exerciseId, 'weight', -weightStep)
                            }
                            className="flex h-7 items-center gap-0.5 rounded-lg border border-border/80 bg-card/80 px-2 text-[11px] font-bold text-foreground hover:border-champagne/50"
                          >
                            <Minus className="h-3 w-3" />
                            {weightStep} {preferredUnit.toLowerCase()}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              adjustNumericDraft(block.exerciseId, 'weight', weightStep)
                            }
                            className="flex h-7 items-center gap-0.5 rounded-lg border border-border/80 bg-card/80 px-2 text-[11px] font-bold text-foreground hover:border-champagne/50"
                          >
                            <Plus className="h-3 w-3 text-champagne" />
                            {weightStep} {preferredUnit.toLowerCase()}
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              adjustNumericDraft(block.exerciseId, 'reps', -1)
                            }
                            className="flex h-7 items-center rounded-lg border border-border/80 bg-card/80 px-2 text-[11px] font-bold text-foreground hover:border-champagne/50"
                          >
                            -1 rep
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              adjustNumericDraft(block.exerciseId, 'reps', 1)
                            }
                            className="flex h-7 items-center rounded-lg border border-border/80 bg-card/80 px-2 text-[11px] font-bold text-foreground hover:border-champagne/50"
                          >
                            +1 rep
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Telemetría 1RM + Divulgación progresiva (#7) para Nota / RPE */}
                  <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
                    {preview1Rm > 0 ? (
                      <p className="text-[11px] text-muted-foreground">
                        1RM est. (Epley):{' '}
                        <strong className="font-numeric text-champagne">
                          {preview1Rm} {preferredUnit.toLowerCase()}
                        </strong>
                      </p>
                    ) : (
                      <span />
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedNotesByEx((prev) => ({
                          ...prev,
                          [block.exerciseId]: !showNotePanel,
                        }))
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-champagne"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      {showNotePanel ? 'Ocultar RPE / nota' : 'RPE / nota'}
                    </button>
                  </div>

                  {showNotePanel && (
                    <div className="mt-2.5 space-y-2 rounded-2xl border border-border/60 bg-secondary/40 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Esfuerzo percibido (RPE)
                        </span>
                        {draft.rpe && (
                          <span className="font-numeric text-[11px] font-bold text-champagne">
                            RPE {draft.rpe}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {RPE_OPTIONS.map((rpeVal) => (
                          <button
                            key={rpeVal}
                            type="button"
                            onClick={() =>
                              updateDraft(block.exerciseId, {
                                rpe: draft.rpe === rpeVal ? '' : rpeVal,
                              })
                            }
                            className={cn(
                              'font-numeric h-7 rounded-lg text-[11px] font-bold transition-colors',
                              draft.rpe === rpeVal
                                ? 'bg-champagne text-champagne-foreground'
                                : 'bg-card text-muted-foreground hover:text-foreground',
                            )}
                          >
                            {rpeVal}
                          </button>
                        ))}
                      </div>
                      <input
                        placeholder={
                          block.planNotes ||
                          'Nota técnica rápida (ej. pausa 2s abajo)...'
                        }
                        value={draft.notes}
                        onChange={(e) =>
                          updateDraft(block.exerciseId, { notes: e.target.value })
                        }
                        className="w-full rounded-xl border border-border/60 bg-card px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-champagne/50 focus:outline-none"
                      />
                    </div>
                  )}

                  {/* CTA principal de completar serie */}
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
                        notes: composedNotes,
                        restSeconds: block.restSeconds,
                      })
                    }
                  >
                    <Check className="h-4 w-4" />
                    Completar Serie {loggedSets.length + 1} · Descansar{' '}
                    {block.restSeconds}s
                  </Button>

                  {/* Navegación rápida en Modo Enfoque */}
                  {focusMode && exerciseBlocks.length > 1 && (
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={focusedIndex === 0}
                        onClick={() => setFocusedIndex((i) => Math.max(0, i - 1))}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Anterior
                      </Button>

                      {focusedIndex < exerciseBlocks.length - 1 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant={targetReached ? 'champagne' : 'secondary'}
                          onClick={() =>
                            setFocusedIndex((i) =>
                              Math.min(exerciseBlocks.length - 1, i + 1),
                            )
                          }
                        >
                          Siguiente ejercicio
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant={targetReached ? 'champagne' : 'secondary'}
                          onClick={handleFinishSession}
                        >
                          Finalizar sesión
                        </Button>
                      )}
                    </div>
                  )}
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

      <WorkoutSummaryModal
        recap={completedRecap}
        unit={preferredUnit}
        onGoProgress={() => {
          setCompletedRecap(null);
          navigate('/progreso');
        }}
        onGoHome={() => {
          setCompletedRecap(null);
          navigate('/inicio');
        }}
      />
    </div>
  );
}
