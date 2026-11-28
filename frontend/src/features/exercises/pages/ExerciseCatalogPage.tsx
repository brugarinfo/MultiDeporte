import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Info,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/shared/EmptyState';
import { ExerciseMedia } from '@/components/shared/ExerciseMedia';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type { ExerciseFilters, ExerciseItem } from '@/lib/types';
import { cn } from '@/lib/utils';
import { ExerciseDetailDialog } from '../components/ExerciseDetailDialog';

export function ExerciseCatalogPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [bodyPart, setBodyPart] = useState('');
  const [equipment, setEquipment] = useState('');
  const [showAllBodyParts, setShowAllBodyParts] = useState(false);
  const [showAllEquipments, setShowAllEquipments] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseItem | null>(
    null,
  );
  const [pickedExercises, setPickedExercises] = useState<ExerciseItem[]>([]);
  const [syncMessage, setSyncMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const { data: filters } = useQuery({
    queryKey: ['exercise-filters'],
    queryFn: async () => {
      const res = await apiRequest<{ data: ExerciseFilters }>(
        '/exercises/filters',
      );
      return res.data;
    },
    staleTime: 1000 * 60 * 10,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['exercises', { search, bodyPart, equipment, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });
      if (search.trim()) params.set('search', search.trim());
      if (bodyPart) params.set('bodyPart', bodyPart);
      if (equipment) params.set('equipment', equipment);

      return apiRequest<{
        data: ExerciseItem[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
        providerConfigured: boolean;
      }>(`/exercises?${params.toString()}`);
    },
  });

  const syncMutation = useMutation({
    mutationFn: async () =>
      apiRequest<{ message: string }>('/exercises/sync', {
        method: 'POST',
        body: {},
      }),
    onSuccess: (res) => {
      setSyncMessage({ type: 'success', text: res.message });
      void queryClient.invalidateQueries({ queryKey: ['exercises'] });
      void queryClient.invalidateQueries({ queryKey: ['exercise-filters'] });
    },
    onError: (err) => {
      setSyncMessage({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'Error al sincronizar el catálogo.',
      });
    },
  });

  const quickStartMutation = useMutation({
    mutationFn: async () =>
      apiRequest('/workouts/start', {
        method: 'POST',
        body: {
          title: `Sesión rápida (${pickedExercises.length} ejercicios)`,
        },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['active-workout'] });
      navigate('/entrenar', {
        state: { quickExercises: pickedExercises },
      });
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.status === 409) {
        navigate('/entrenar', {
          state: { quickExercises: pickedExercises },
        });
      }
    },
  });

  const togglePick = (exercise: ExerciseItem) => {
    setPickedExercises((prev) =>
      prev.some((e) => e.id === exercise.id)
        ? prev.filter((e) => e.id !== exercise.id)
        : [...prev, exercise],
    );
  };

  const exercises = data?.data ?? [];
  const pagination = data?.pagination;

  // Principio de Pareto (#5) + Divulgación progresiva (#7):
  // Mostrar los 6 filtros más frecuentes primero y expandir el resto a demanda.
  const allBodyParts = filters?.bodyParts ?? [];
  const visibleBodyParts = showAllBodyParts
    ? allBodyParts
    : allBodyParts.slice(0, 6);
  const allEquipments = filters?.equipments ?? [];
  const visibleEquipments = showAllEquipments
    ? allEquipments
    : allEquipments.slice(0, 6);
  const hasActiveFilters = Boolean(search.trim() || bodyPart || equipment);

  return (
    <div className="space-y-4">
      {/* Barra de búsqueda estilo Aura Fit Pro */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            placeholder="Buscar por ejercicio, músculo o máquina..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="h-12 w-full rounded-2xl border border-border bg-card pl-10 pr-10 text-sm text-foreground shadow-sm placeholder:text-muted-foreground/75 focus:border-champagne/60 focus:outline-none focus:ring-2 focus:ring-champagne/20"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/rutinas/nueva')}
          title="Crear rutina nueva"
          aria-label="Crear rutina nueva"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-champagne shadow-sm transition-colors hover:border-champagne/50"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {/* Fila 1: Chips horizontales de grupos musculares */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => {
            setBodyPart('');
            setPage(1);
          }}
          className={cn(
            'shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all',
            bodyPart === ''
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'border border-border/80 bg-card text-muted-foreground hover:text-foreground',
          )}
        >
          Todos
        </button>
        {visibleBodyParts.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => {
              setBodyPart(bodyPart === item.value ? '' : item.value);
              setPage(1);
            }}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all',
              bodyPart === item.value
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'border border-border/80 bg-card text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
        {allBodyParts.length > 6 && (
          <button
            type="button"
            onClick={() => setShowAllBodyParts((prev) => !prev)}
            className="shrink-0 rounded-full border border-dashed border-champagne/45 bg-champagne-soft/40 px-3.5 py-2 text-xs font-bold text-champagne dark:bg-champagne/10"
          >
            {showAllBodyParts ? 'Ver menos' : `+${allBodyParts.length - 6} más`}
          </button>
        )}
      </div>

      {/* Fila 2: Chips de equipo con prefijo EQUIPO: */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
          <SlidersHorizontal className="h-3 w-3 text-champagne" />
          Equipo:
        </span>
        <button
          type="button"
          onClick={() => {
            setEquipment('');
            setPage(1);
          }}
          className={cn(
            'shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all',
            equipment === ''
              ? 'border border-champagne/40 bg-champagne-soft text-champagne dark:bg-champagne/20'
              : 'border border-border/70 bg-secondary/70 text-muted-foreground hover:text-foreground',
          )}
        >
          Cualquiera
        </button>
        {visibleEquipments.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => {
              setEquipment(equipment === item.value ? '' : item.value);
              setPage(1);
            }}
            className={cn(
              'shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all',
              equipment === item.value
                ? 'border border-champagne/40 bg-champagne-soft text-champagne dark:bg-champagne/20'
                : 'border border-border/70 bg-secondary/70 text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
        {allEquipments.length > 6 && (
          <button
            type="button"
            onClick={() => setShowAllEquipments((prev) => !prev)}
            className="shrink-0 rounded-full border border-dashed border-border px-3 py-1.5 text-[11px] font-bold text-muted-foreground hover:border-champagne/40 hover:text-champagne"
          >
            {showAllEquipments ? 'Menos' : `+${allEquipments.length - 6}`}
          </button>
        )}
      </div>

      {syncMessage && (
        <div
          className={cn(
            'rounded-2xl border px-3.5 py-2.5 text-xs font-semibold',
            syncMessage.type === 'success'
              ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-champagne/40 bg-champagne-soft text-champagne',
          )}
        >
          {syncMessage.text}
        </div>
      )}

      {/* Encabezado de resultados */}
      <div className="flex items-center justify-between pt-0.5">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-base font-bold text-foreground">
            Ejercicios disponibles
          </h2>
          {pagination && (
            <Badge tone="gold" className="font-numeric">
              {pagination.total}
            </Badge>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setBodyPart('');
                setEquipment('');
                setPage(1);
              }}
              className="text-[11px] font-bold text-champagne hover:underline"
            >
              Limpiar
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={syncMutation.isPending}
          onClick={() => {
            setSyncMessage(null);
            syncMutation.mutate();
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-champagne/40 hover:text-champagne disabled:opacity-50"
        >
          {syncMutation.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin text-champagne" />
          ) : (
            <RefreshCw className="h-3 w-3 text-champagne" />
          )}
          Sincronizar
        </button>
      </div>

      {/* Tarjetas de ejercicios estilo Aura Fit Pro */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-champagne" />
        </div>
      ) : exercises.length === 0 ? (
        <EmptyState
          icon={<Dumbbell className="h-6 w-6" />}
          title="No encontramos ejercicios"
          description="Prueba quitando alguno de los filtros o buscando con otro término."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setBodyPart('');
                setEquipment('');
                setPage(1);
              }}
            >
              Limpiar filtros
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {exercises.map((exercise) => {
            const pickIndex = pickedExercises.findIndex(
              (e) => e.id === exercise.id,
            );
            const isPicked = pickIndex !== -1;

            return (
              <Card
                key={exercise.id}
                className={cn(
                  'overflow-hidden p-3.5 transition-all',
                  isPicked && 'border-champagne/60 ring-1 ring-champagne/30',
                )}
              >
                <div className="flex items-start gap-3.5">
                  {/* Miniatura con botón de play para ver animación GIF */}
                  <button
                    type="button"
                    onClick={() => setSelectedExercise(exercise)}
                    aria-label={`Ver animación de ${exercise.nameEs}`}
                    className="group relative h-20 w-20 shrink-0"
                  >
                    <ExerciseMedia
                      mediaUrl={`${exercise.mediaUrl}?variant=thumb`}
                      hasMedia={exercise.hasMedia}
                      alt={exercise.nameEs}
                      className="h-20 w-20"
                    />
                    <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/20 transition-colors group-hover:bg-black/35">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white shadow-sm backdrop-blur-sm">
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                      </span>
                    </span>
                    {isPicked && (
                      <span className="font-numeric absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-champagne text-[11px] font-extrabold text-champagne-foreground shadow-sm">
                        {pickIndex + 1}
                      </span>
                    )}
                  </button>

                  {/* Metadatos del ejercicio */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10px] font-bold uppercase tracking-[0.09em] text-champagne">
                      {exercise.bodyPartEs} / {exercise.targetMuscleEs}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedExercise(exercise)}
                      className="font-display mt-0.5 block w-full truncate text-left text-base font-bold text-foreground hover:text-champagne"
                    >
                      {exercise.nameEs}
                    </button>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-lg border border-border/70 bg-secondary/80 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {exercise.equipmentEs}
                      </span>
                      {exercise.isCompound && (
                        <Badge tone="glacier" className="text-[10px]">
                          Multiarticular
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Pie de acciones */}
                <div className="mt-3 flex items-center gap-2 border-t border-border/50 pt-3">
                  <button
                    type="button"
                    onClick={() => togglePick(exercise)}
                    className={cn(
                      'flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all active:scale-[0.98]',
                      isPicked
                        ? 'bg-champagne text-champagne-foreground shadow-sm'
                        : 'border border-border bg-secondary/80 text-foreground hover:border-champagne/40',
                    )}
                  >
                    {isPicked ? (
                      <>
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        En sesión rápida (#{pickIndex + 1})
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5 text-champagne" />
                        Añadir a sesión
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label={`Ver técnica de ${exercise.nameEs}`}
                    onClick={() => setSelectedExercise(exercise)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/80 text-muted-foreground transition-colors hover:border-champagne/40 hover:text-champagne"
                  >
                    <Info className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Paginación */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </Button>
          <span className="font-numeric text-xs font-medium text-muted-foreground">
            Página {pagination.page} de {pagination.totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Siguiente
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Barra flotante inferior al seleccionar ejercicios */}
      {pickedExercises.length > 0 && (
        <div className="fixed inset-x-4 bottom-20 z-30 mx-auto flex max-w-md items-center gap-2.5 rounded-3xl border border-champagne/40 bg-card/95 p-2 shadow-2xl backdrop-blur-xl">
          <Button
            type="button"
            variant="secondary"
            size="default"
            onClick={() => setPickedExercises([])}
            className="flex-1"
          >
            <X className="h-4 w-4" />
            Limpiar
          </Button>
          <Button
            type="button"
            size="default"
            disabled={quickStartMutation.isPending}
            onClick={() => quickStartMutation.mutate()}
            className="flex-[1.5]"
          >
            {quickStartMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            Iniciar ({pickedExercises.length})
          </Button>
        </div>
      )}

      <ExerciseDetailDialog
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
      />
    </div>
  );
}
