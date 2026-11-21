import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ClipboardList,
  Clock,
  Edit3,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type { Routine } from '@/lib/types';
import { RoutineGeneratorDialog } from '../components/RoutineGeneratorDialog';

export function RoutinesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [generatorOpen, setGeneratorOpen] = useState(false);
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Mis Rutinas</h1>
          <p className="text-sm text-muted-foreground">
            Genera un split según tu deporte o crea tus propias sesiones.
          </p>
        </div>

        <div className="flex gap-2">
          <Button size="sm" onClick={() => setGeneratorOpen(true)}>
            <Sparkles className="h-4 w-4" />
            Sugerir plan
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate('/rutinas/nueva')}
          >
            <Plus className="h-4 w-4" />
            Crear
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
          {actionError}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : routines.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="Aún no tienes rutinas cargadas"
          description="Genera una sugerencia semanal adaptada a tu deporte, días y tiempo, o arma una rutina desde cero."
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
        <div className="space-y-3">
          {routines.map((routine) => (
            <Card key={routine.id} className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-1.5">
                      <Badge
                        tone={
                          routine.source === 'GENERATED' ? 'primary' : 'secondary'
                        }
                        className="text-[10px]"
                      >
                        {routine.source === 'GENERATED'
                          ? 'Sugerida'
                          : 'Personalizada'}
                      </Badge>
                      {routine.splitName && (
                        <span className="truncate text-[11px] font-medium text-muted-foreground">
                          {routine.splitName}
                        </span>
                      )}
                    </div>
                    <CardTitle className="truncate">{routine.name}</CardTitle>
                    {routine.description && (
                      <CardDescription className="mt-0.5 line-clamp-2 text-xs">
                        {routine.description}
                      </CardDescription>
                    )}
                  </div>

                  {routine.estimatedMinutes && (
                    <Badge tone="outline" className="shrink-0">
                      <Clock className="h-3 w-3" />
                      {routine.estimatedMinutes}m
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="space-y-1 rounded-xl bg-background/50 p-2.5">
                  {routine.exercises.slice(0, 5).map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-foreground/90">
                        {idx + 1}. {item.exercise.nameEs}
                      </span>
                      <span className="shrink-0 font-semibold text-muted-foreground">
                        {item.targetSets}×{item.minReps}-{item.maxReps}
                      </span>
                    </div>
                  ))}
                  {routine.exercises.length > 5 && (
                    <p className="pt-1 text-[11px] text-muted-foreground">
                      +{routine.exercises.length - 5} ejercicios más
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    className="flex-1"
                    disabled={startWorkoutMutation.isPending}
                    onClick={() => startWorkoutMutation.mutate(routine.id)}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Iniciar entrenamiento
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    title="Editar rutina"
                    onClick={() => navigate(`/rutinas/${routine.id}/editar`)}
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Eliminar rutina"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      if (
                        window.confirm(
                          `¿Eliminar la rutina "${routine.name}"? Tu historial previo se mantendrá intacto.`,
                        )
                      ) {
                        deleteMutation.mutate(routine.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <RoutineGeneratorDialog
        open={generatorOpen}
        onOpenChange={setGeneratorOpen}
        onSaved={() => void queryClient.invalidateQueries({ queryKey: ['routines'] })}
      />
    </div>
  );
}
