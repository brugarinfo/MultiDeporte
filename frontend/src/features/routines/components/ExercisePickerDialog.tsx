import { useQuery } from '@tanstack/react-query';
import { Loader2, Search } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { ModalDialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { apiRequest } from '@/lib/api-client';
import type { ExerciseFilters, ExerciseItem } from '@/lib/types';

export function ExercisePickerDialog({
  open,
  onOpenChange,
  onSelect,
  title = 'Seleccionar ejercicio',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (exercise: ExerciseItem) => void;
  title?: string;
}) {
  const [search, setSearch] = useState('');
  const [bodyPart, setBodyPart] = useState('');

  const { data: filters } = useQuery({
    queryKey: ['exercise-filters'],
    queryFn: async () => {
      const res = await apiRequest<{ data: ExerciseFilters }>(
        '/exercises/filters',
      );
      return res.data;
    },
    enabled: open,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['exercise-picker', { search, bodyPart }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: '1', limit: '30' });
      if (search.trim()) params.set('search', search.trim());
      if (bodyPart) params.set('bodyPart', bodyPart);
      const res = await apiRequest<{ data: ExerciseItem[] }>(
        `/exercises?${params.toString()}`,
      );
      return res.data;
    },
    enabled: open,
  });

  return (
    <ModalDialog open={open} onOpenChange={onOpenChange} title={title}>
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar ejercicio..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          aria-label="Grupo muscular"
          value={bodyPart}
          onChange={(e) => setBodyPart(e.target.value)}
          className="h-10 w-full rounded-2xl border border-border bg-secondary/70 px-3 text-xs font-medium text-foreground focus:border-champagne/60 focus:outline-none"
        >
          <option value="">Todos los grupos musculares</option>
          {(filters?.bodyParts ?? []).map((bp) => (
            <option key={bp.value} value={bp.value}>
              {bp.label}
            </option>
          ))}
        </select>

        <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-champagne" />
            </div>
          ) : (data ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Sin resultados para esa búsqueda.
            </p>
          ) : (
            (data ?? []).map((exercise) => (
              <button
                key={exercise.id}
                type="button"
                onClick={() => {
                  onSelect(exercise);
                  onOpenChange(false);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border border-border bg-secondary/50 p-3 text-left transition-colors hover:border-champagne/50 hover:bg-secondary"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {exercise.nameEs}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {exercise.targetMuscleEs} · {exercise.equipmentEs}
                  </p>
                </div>
                <Badge tone="gold" className="shrink-0 text-[10px]">
                  Elegir
                </Badge>
              </button>
            ))
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
