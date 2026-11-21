import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/dialog';
import { Label } from '@/components/ui/input';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type {
  ExperienceLevel,
  GeneratedSplitPlan,
  SportCatalogResponse,
  SportType,
  TrainingGoal,
} from '@/lib/types';

export function RoutineGeneratorDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: catalog } = useQuery({
    queryKey: ['sports-catalog'],
    queryFn: async () => {
      const res = await apiRequest<{ data: SportCatalogResponse }>(
        '/catalog/sports',
      );
      return res.data;
    },
    enabled: open,
  });

  const [sport, setSport] = useState<SportType>(
    user?.profile?.primarySport ?? 'BODYBUILDING',
  );
  const [daysPerWeek, setDaysPerWeek] = useState(
    user?.profile?.daysPerWeek ?? 3,
  );
  const [sessionDurationMin, setSessionDurationMin] = useState(
    user?.profile?.sessionDurationMin ?? 60,
  );
  const [goal, setGoal] = useState<TrainingGoal>(
    user?.profile?.goal ?? 'GENERAL_FITNESS',
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    user?.profile?.experienceLevel ?? 'INTERMEDIATE',
  );
  const [suggestion, setSuggestion] = useState<GeneratedSplitPlan | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && user?.profile) {
      setSport(user.profile.primarySport);
      setDaysPerWeek(user.profile.daysPerWeek);
      setSessionDurationMin(user.profile.sessionDurationMin);
      setGoal(user.profile.goal);
      setExperienceLevel(user.profile.experienceLevel);
    }
  }, [open, user?.profile]);

  const previewMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest<{
        data: { suggestion: GeneratedSplitPlan };
      }>('/routines/generate', {
        method: 'POST',
        body: {
          sport,
          daysPerWeek,
          sessionDurationMin,
          goal,
          experienceLevel,
          save: false,
        },
      });
      return res.data.suggestion;
    },
    onSuccess: (plan) => {
      setError(null);
      setSuggestion(plan);
    },
    onError: (err) => {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo generar la sugerencia.',
      );
    },
  });

  const applyMutation = useMutation({
    mutationFn: async (plan: GeneratedSplitPlan) => {
      return apiRequest('/routines/apply-suggestion', {
        method: 'POST',
        body: {
          splitName: plan.splitName,
          sportContext: plan.sport,
          routines: plan.routines.map((day) => ({
            name: day.name,
            description: day.description,
            dayNumber: day.dayNumber,
            estimatedMinutes: day.estimatedMinutes,
            exercises: day.exercises.map((ex, idx) => ({
              exerciseId: ex.exerciseId,
              orderIndex: idx,
              targetSets: ex.targetSets,
              minReps: ex.minReps,
              maxReps: ex.maxReps,
              restSeconds: ex.restSeconds,
              notes: ex.notes,
            })),
          })),
        },
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['routines'] });
      setSuggestion(null);
      onSaved();
      onOpenChange(false);
    },
    onError: (err) => {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo guardar el plan sugerido.',
      );
    },
  });

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Generador Inteligente de Rutinas"
      description="Sugiere un split semanal adaptado a tu deporte, días disponibles y duración."
      className="max-w-xl"
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/15 p-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Deporte</Label>
            <select
              value={sport}
              onChange={(e) => setSport(e.target.value as SportType)}
              className="h-10 w-full rounded-xl border border-input bg-background/80 px-3 text-sm text-foreground"
            >
              {(catalog?.sports ?? []).map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label>Objetivo</Label>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as TrainingGoal)}
              className="h-10 w-full rounded-xl border border-input bg-background/80 px-3 text-sm text-foreground"
            >
              {(catalog?.goals ?? []).map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label>Días por semana</Label>
            <select
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-input bg-background/80 px-3 text-sm text-foreground"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d} {d === 1 ? 'día' : 'días'} / semana
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label>Duración por sesión</Label>
            <select
              value={sessionDurationMin}
              onChange={(e) => setSessionDurationMin(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-input bg-background/80 px-3 text-sm text-foreground"
            >
              {[30, 45, 60, 75, 90].map((m) => (
                <option key={m} value={m}>
                  {m} minutos
                </option>
              ))}
            </select>
          </div>
        </div>

        <Button
          className="w-full"
          disabled={previewMutation.isPending}
          onClick={() => previewMutation.mutate()}
        >
          {previewMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Calculando división semanal...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {suggestion ? 'Regenerar propuesta' : 'Generar propuesta'}
            </>
          )}
        </Button>

        {suggestion && (
          <div className="space-y-3 border-t border-border pt-4">
            <div>
              <h4 className="text-base font-bold text-primary">
                {suggestion.splitName}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {suggestion.rationale}
              </p>
            </div>

            <div className="space-y-2.5">
              {suggestion.routines.map((day) => (
                <div
                  key={day.dayNumber}
                  className="rounded-xl border border-border bg-background/60 p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-foreground">
                      {day.name}
                    </span>
                    <Badge tone="secondary" className="text-[10px]">
                      {day.focusTag}
                    </Badge>
                  </div>
                  <ul className="space-y-1.5">
                    {day.exercises.map((ex, idx) => (
                      <li
                        key={`${ex.exerciseId}-${idx}`}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate text-foreground/90">
                          {idx + 1}. {ex.exercise.nameEs}
                        </span>
                        <span className="shrink-0 font-semibold text-primary">
                          {ex.targetSets}×{ex.minReps}-{ex.maxReps} · {ex.restSeconds}s
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <Button
              size="lg"
              className="w-full"
              disabled={applyMutation.isPending}
              onClick={() => applyMutation.mutate(suggestion)}
            >
              {applyMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando plan...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Aceptar y guardar estas {suggestion.routines.length} rutinas
                </>
              )}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              Luego podrás editar cualquier rutina, cambiar ejercicios, orden o series.
            </p>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
