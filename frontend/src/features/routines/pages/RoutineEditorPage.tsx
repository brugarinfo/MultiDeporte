import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type { ExerciseItem, Routine } from '@/lib/types';
import { ExercisePickerDialog } from '../components/ExercisePickerDialog';

interface EditableExercise {
  localKey: string;
  exerciseId: string;
  nameEs: string;
  targetMuscleEs: string;
  equipmentEs: string;
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
  notes: string;
}

export function RoutineEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(60);
  const [items, setItems] = useState<EditableExercise[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [swapIndex, setSwapIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: existingRoutine, isLoading } = useQuery({
    queryKey: ['routine', id],
    queryFn: async () => {
      const res = await apiRequest<{ data: Routine }>(`/routines/${id}`);
      return res.data;
    },
    enabled: isEditing,
  });

  useEffect(() => {
    if (existingRoutine) {
      setName(existingRoutine.name);
      setDescription(existingRoutine.description ?? '');
      setEstimatedMinutes(existingRoutine.estimatedMinutes ?? 60);
      setItems(
        existingRoutine.exercises.map((ex, idx) => ({
          localKey: `${ex.id}-${idx}`,
          exerciseId: ex.exerciseId,
          nameEs: ex.exercise.nameEs,
          targetMuscleEs: ex.exercise.targetMuscleEs,
          equipmentEs: ex.exercise.equipmentEs,
          targetSets: ex.targetSets,
          minReps: ex.minReps,
          maxReps: ex.maxReps,
          restSeconds: ex.restSeconds,
          notes: ex.notes ?? '',
        })),
      );
    }
  }, [existingRoutine]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        estimatedMinutes,
        exercises: items.map((item, idx) => ({
          exerciseId: item.exerciseId,
          orderIndex: idx,
          targetSets: item.targetSets,
          minReps: item.minReps,
          maxReps: Math.max(item.minReps, item.maxReps),
          restSeconds: item.restSeconds,
          notes: item.notes.trim() || null,
        })),
      };

      if (isEditing) {
        return apiRequest(`/routines/${id}`, {
          method: 'PUT',
          body: payload,
        });
      }
      return apiRequest('/routines', {
        method: 'POST',
        body: payload,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['routines'] });
      navigate('/rutinas');
    },
    onError: (err) => {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo guardar la rutina.',
      );
    },
  });

  const handleSelectExercise = (exercise: ExerciseItem) => {
    if (swapIndex !== null) {
      setItems((prev) =>
        prev.map((item, idx) =>
          idx === swapIndex
            ? {
                ...item,
                exerciseId: exercise.id,
                nameEs: exercise.nameEs,
                targetMuscleEs: exercise.targetMuscleEs,
                equipmentEs: exercise.equipmentEs,
              }
            : item,
        ),
      );
      setSwapIndex(null);
      return;
    }

    setItems((prev) => [
      ...prev,
      {
        localKey: `${exercise.id}-${Date.now()}`,
        exerciseId: exercise.id,
        nameEs: exercise.nameEs,
        targetMuscleEs: exercise.targetMuscleEs,
        equipmentEs: exercise.equipmentEs,
        targetSets: 3,
        minReps: 8,
        maxReps: 12,
        restSeconds: 90,
        notes: '',
      },
    ]);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const current = next[index]!;
      next[index] = next[target]!;
      next[target] = current;
      return next;
    });
  };

  const updateItem = (
    index: number,
    patch: Partial<EditableExercise>,
  ) => {
    setItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError('Agrega al menos un ejercicio antes de guardar la rutina.');
      return;
    }
    saveMutation.mutate();
  };

  if (isEditing && isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-champagne" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          size="icon"
          variant="secondary"
          onClick={() => navigate('/rutinas')}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="font-display text-xl font-extrabold tracking-tight text-foreground">
            {isEditing ? 'Editar Rutina' : 'Nueva Rutina'}
          </h1>
          <p className="text-xs text-muted-foreground">
            Personaliza ejercicios, orden, series, repeticiones y descansos.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/15 p-3 text-sm font-medium text-destructive">
          {error}
        </div>
      )}

      <Card>
        <CardContent className="space-y-3 pt-4">
          <div className="space-y-1.5">
            <Label htmlFor="routine-name">Nombre de la rutina</Label>
            <Input
              id="routine-name"
              required
              minLength={2}
              placeholder="Ej. Día 1 · Fuerza Piernas y Core"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="routine-desc">Descripción / Enfoque</Label>
              <Input
                id="routine-desc"
                placeholder="Ej. Enfoque unilateral y prevención de rodilla"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="routine-mins">Duración estimada (min)</Label>
              <Input
                id="routine-mins"
                type="number"
                min={10}
                max={240}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
          Ejercicios ({items.length})
        </h2>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setSwapIndex(null);
            setPickerOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Agregar ejercicio
        </Button>
      </div>

      <div className="space-y-3">
        {items.map((item, idx) => (
          <Card key={item.localKey}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone="gold" className="text-[10px]">
                      #{idx + 1}
                    </Badge>
                    <CardTitle className="truncate text-sm">
                      {item.nameEs}
                    </CardTitle>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.targetMuscleEs} · {item.equipmentEs}
                  </p>
                </div>

                <div className="flex items-center gap-0.5">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    title="Subir"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    title="Bajar"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    title="Cambiar ejercicio"
                    onClick={() => {
                      setSwapIndex(idx);
                      setPickerOpen(true);
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    title="Quitar"
                    onClick={() =>
                      setItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-2.5">
              <div className="grid grid-cols-4 gap-2">
                <div className="space-y-1">
                  <Label className="text-[10px]">Series</Label>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={item.targetSets}
                    onChange={(e) =>
                      updateItem(idx, { targetSets: Number(e.target.value) })
                    }
                    className="font-numeric h-9 px-2 text-center"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px]">Reps mín</Label>
                  <Input
                    type="number"
                    min={1}
                    max={200}
                    value={item.minReps}
                    onChange={(e) =>
                      updateItem(idx, { minReps: Number(e.target.value) })
                    }
                    className="font-numeric h-9 px-2 text-center"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px]">Reps máx</Label>
                  <Input
                    type="number"
                    min={1}
                    max={200}
                    value={item.maxReps}
                    onChange={(e) =>
                      updateItem(idx, { maxReps: Number(e.target.value) })
                    }
                    className="font-numeric h-9 px-2 text-center"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px]">Desc. (s)</Label>
                  <Input
                    type="number"
                    min={10}
                    max={600}
                    step={5}
                    value={item.restSeconds}
                    onChange={(e) =>
                      updateItem(idx, { restSeconds: Number(e.target.value) })
                    }
                    className="font-numeric h-9 px-2 text-center"
                  />
                </div>
              </div>

              <Input
                placeholder="Nota técnica opcional (ej. tempo excéntrico 3s)..."
                value={item.notes}
                onChange={(e) => updateItem(idx, { notes: e.target.value })}
                className="h-9 text-xs"
              />
            </CardContent>
          </Card>
        ))}
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={saveMutation.isPending}
      >
        {saveMutation.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Guardando rutina...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            Guardar rutina
          </>
        )}
      </Button>

      <ExercisePickerDialog
        open={pickerOpen}
        onOpenChange={(open) => {
          setPickerOpen(open);
          if (!open) setSwapIndex(null);
        }}
        onSelect={handleSelectExercise}
        title={
          swapIndex !== null
            ? 'Reemplazar ejercicio'
            : 'Agregar ejercicio a la rutina'
        }
      />
    </form>
  );
}
