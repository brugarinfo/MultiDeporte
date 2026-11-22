import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { ExerciseMedia } from '@/components/shared/ExerciseMedia';
import { Badge } from '@/components/ui/badge';
import { ModalDialog } from '@/components/ui/dialog';
import { apiRequest } from '@/lib/api-client';
import type { ExerciseItem } from '@/lib/types';

export function ExerciseDetailDialog({
  exercise,
  onClose,
}: {
  exercise: ExerciseItem | null;
  onClose: () => void;
}) {
  const { data: detailedExercise, isFetching } = useQuery({
    queryKey: ['exercise-detail', exercise?.id],
    queryFn: async () => {
      const res = await apiRequest<{ data: ExerciseItem }>(
        `/exercises/${exercise!.id}`,
      );
      return res.data;
    },
    enabled: Boolean(exercise?.id),
    staleTime: 1000 * 60 * 10,
  });

  if (!exercise) return null;

  const current = detailedExercise ?? exercise;

  const instructions =
    current.instructionsEs.length > 0
      ? current.instructionsEs
      : current.instructions;

  const secondaryMuscles = Array.from(
    new Set(
      current.secondaryMusclesEs.length > 0
        ? current.secondaryMusclesEs
        : current.secondaryMuscles,
    ),
  );

  return (
    <ModalDialog
      variant="sheet"
      open={Boolean(exercise)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={current.nameEs}
      description={`${current.bodyPartEs} · ${current.equipmentEs}`}
    >
      <div className="space-y-5">
        <div className="rounded-3xl border border-border bg-white p-3 shadow-inner">
          <ExerciseMedia
            mediaUrl={`${current.mediaUrl}?variant=gif`}
            hasMedia={current.hasMedia}
            alt={current.nameEs}
            className="h-60 w-full border-0"
          />
          <p className="mt-1.5 text-center text-[10px] font-medium text-slate-500">
            Animación: © Gym visual — gymvisual.com
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge tone="gold">{current.bodyPartEs}</Badge>
          <Badge tone="secondary">Músculo principal: {current.targetMuscleEs}</Badge>
          <Badge tone="outline">{current.equipmentEs}</Badge>
          {current.isCompound && <Badge tone="glacier">Multiarticular</Badge>}
        </div>

        {secondaryMuscles.length > 0 && (
          <div className="space-y-1.5">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
              Músculos secundarios
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {secondaryMuscles.map((muscle) => (
                <Badge key={muscle} tone="outline">
                  {muscle}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          <h4 className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
            Cómo ejecutarlo paso a paso
          </h4>
          {instructions.length > 0 ? (
            <ol className="space-y-2 text-sm leading-relaxed text-foreground/90">
              {instructions.map((step, index) => (
                <li
                  key={index}
                  className="flex gap-3 rounded-2xl border border-border/60 bg-secondary/60 p-3.5"
                >
                  <span className="font-numeric flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-champagne-soft text-xs font-extrabold text-champagne dark:bg-champagne/20">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          ) : isFetching ? (
            <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-champagne" />
              Cargando explicación en español...
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Sin instrucciones detalladas disponibles.
            </p>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
