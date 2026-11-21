import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/shared/EmptyState';
import { ExerciseMedia } from '@/components/shared/ExerciseMedia';
import { Button } from '@/components/ui/button';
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
            : 'Error al sincronizar con ExerciseDB.',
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

  return (
    <div className="space-y-4">
      {/* Encabezado limpio estilo pestañas superiores */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Ejercicios
          </h1>
          <p className="text-xs text-slate-500">
            Toca para armar tu sesión o usa la lupa para ver la técnica
          </p>
        </div>
        <button
          type="button"
          disabled={syncMutation.isPending}
          onClick={() => {
            setSyncMessage(null);
            syncMutation.mutate();
          }}
          title="Actualizar catálogo desde ExerciseDB"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          {syncMutation.isPending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-primary" />
          )}
          Sincronizar
        </button>
      </div>

      {syncMessage && (
        <div
          className={cn(
            'rounded-2xl border px-3.5 py-2.5 text-xs font-semibold',
            syncMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-800',
          )}
        >
          {syncMessage.text}
        </div>
      )}

      {/* Barra de búsqueda + botón + oscuro circular (igual al diseño de referencia) */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <input
            placeholder="Buscar ejercicio o músculo..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="h-12 w-full rounded-2xl border border-slate-200/90 bg-white pl-4 pr-11 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
          {search ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('/rutinas/nueva')}
          title="Crear rutina nueva"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white shadow-sm transition-transform hover:bg-slate-800 active:scale-95"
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
            'shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all',
            bodyPart === ''
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70',
          )}
        >
          Todos
        </button>
        {(filters?.bodyParts ?? []).map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => {
              setBodyPart(bodyPart === item.value ? '' : item.value);
              setPage(1);
            }}
            className={cn(
              'shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all',
              bodyPart === item.value
                ? 'bg-primary text-white shadow-sm shadow-primary/25'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Fila 2: Chips horizontales de equipamiento */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setEquipment('');
            setPage(1);
          }}
          className={cn(
            'shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-all',
            equipment === ''
              ? 'bg-rose-50 font-semibold text-primary ring-1 ring-rose-200'
              : 'bg-slate-100/90 text-slate-500 hover:bg-slate-200/70',
          )}
        >
          Todo el equipo
        </button>
        {(filters?.equipments ?? []).map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => {
              setEquipment(equipment === item.value ? '' : item.value);
              setPage(1);
            }}
            className={cn(
              'shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-all',
              equipment === item.value
                ? 'bg-rose-50 font-semibold text-primary ring-1 ring-rose-200'
                : 'bg-slate-100/90 text-slate-500 hover:bg-slate-200/70',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Contador de resultados */}
      <div className="flex items-center justify-between pt-1">
        <span className="text-sm font-extrabold text-slate-900">
          {bodyPart
            ? (filters?.bodyParts.find((b) => b.value === bodyPart)?.label ??
              'Resultados')
            : 'Todos'}
        </span>
        {pagination && (
          <span className="text-xs font-medium text-slate-400">
            {pagination.total} ejercicios locales
          </span>
        )}
      </div>

      {/* Lista minimalista sobre tarjeta blanca limpia */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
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
        <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          {exercises.map((exercise) => {
            const pickIndex = pickedExercises.findIndex(
              (e) => e.id === exercise.id,
            );
            const isPicked = pickIndex !== -1;

            return (
              <div
                key={exercise.id}
                onClick={() => togglePick(exercise)}
                className={cn(
                  'flex cursor-pointer items-center gap-3.5 px-3.5 py-3 transition-colors',
                  isPicked ? 'bg-rose-50/60' : 'hover:bg-slate-50/70',
                )}
              >
                <div className="relative h-14 w-14 shrink-0">
                  <ExerciseMedia
                    mediaUrl={`${exercise.mediaUrl}?variant=thumb`}
                    hasMedia={exercise.hasMedia}
                    alt={exercise.nameEs}
                    className="h-14 w-14"
                  />
                  {isPicked && (
                    <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-extrabold text-white shadow-sm">
                      {pickIndex + 1}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-bold text-slate-900">
                    {exercise.nameEs}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {exercise.targetMuscleEs} · {exercise.equipmentEs}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={`Ver detalles de ${exercise.nameEs}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedExercise(exercise);
                  }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Paginación */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </Button>
          <span className="text-xs font-medium text-slate-500">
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

      {/* Barra flotante inferior al seleccionar ejercicios (igual al botón Iniciar (2) de la referencia) */}
      {pickedExercises.length > 0 && (
        <div className="fixed inset-x-4 bottom-24 z-30 mx-auto flex max-w-md items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPickedExercises([])}
            className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white text-sm font-bold text-slate-700 shadow-lg"
          >
            <X className="h-4 w-4" />
            Limpiar
          </button>
          <button
            type="button"
            disabled={quickStartMutation.isPending}
            onClick={() => quickStartMutation.mutate()}
            className="flex h-12 flex-[1.4] items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-bold text-white shadow-lg shadow-primary/30 transition-transform active:scale-95 disabled:opacity-60"
          >
            {quickStartMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            Iniciar
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-extrabold text-primary">
              {pickedExercises.length}
            </span>
          </button>
        </div>
      )}

      <ExerciseDetailDialog
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
      />
    </div>
  );
}
