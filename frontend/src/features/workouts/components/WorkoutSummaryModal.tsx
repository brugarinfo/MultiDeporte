import {
  Award,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/dialog';
import type { WeightUnit } from '@/lib/types';
import { formatDuration, formatWeight } from '@/lib/utils';

export interface CompletedWorkoutRecap {
  title: string;
  durationSeconds: number;
  totalVolumeKg: number;
  totalSets: number;
  exercisesCount: number;
  prSets: Array<{
    exerciseNameEs: string;
    weightLabel: string;
    reps: number;
  }>;
}

/**
 * Regla del pico y el final (Peak-End Rule) + Ley de región común:
 * Cierre emocional memorable al completar un entrenamiento, destacando
 * el logro máximo (PRs) y el volumen total antes de salir.
 */
export function WorkoutSummaryModal({
  recap,
  unit,
  onGoProgress,
  onGoHome,
}: {
  recap: CompletedWorkoutRecap | null;
  unit: WeightUnit;
  onGoProgress: () => void;
  onGoHome: () => void;
}) {
  if (!recap) return null;

  const hasPrs = recap.prSets.length > 0;

  return (
    <ModalDialog
      open={Boolean(recap)}
      onOpenChange={(open) => {
        if (!open) onGoProgress();
      }}
      title={hasPrs ? '¡Entrenamiento con Récord!' : '¡Sesión Completada!'}
      description={recap.title}
    >
      <div className="space-y-5">
        {/* Hero emocional de cierre */}
        <div className="relative overflow-hidden rounded-3xl border border-champagne/40 bg-gradient-to-br from-champagne-soft/90 via-card to-card p-5 text-center dark:from-champagne/20">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-champagne text-champagne-foreground shadow-[0_8px_24px_rgba(226,183,116,0.4)]">
            {hasPrs ? (
              <Trophy className="h-7 w-7" />
            ) : (
              <CheckCircle2 className="h-7 w-7" />
            )}
          </div>
          <h3 className="font-display mt-3 text-xl font-extrabold tracking-tight text-foreground">
            {hasPrs
              ? `Rompiste ${recap.prSets.length} ${
                  recap.prSets.length === 1 ? 'récord personal' : 'récords personales'
                }`
              : 'Gran constancia hoy'}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Cada serie suma a tu progresión semanal y actualiza tu 1RM automáticamente.
          </p>
        </div>

        {/* Región común de telemetría final */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-border/70 bg-secondary/50 p-3 text-center">
            <Clock className="mx-auto h-4 w-4 text-glacier" />
            <p className="font-numeric mt-1.5 text-base font-extrabold text-foreground">
              {formatDuration(recap.durationSeconds)}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Duración
            </p>
          </div>

          <div className="rounded-2xl border border-border/70 bg-secondary/50 p-3 text-center">
            <Flame className="mx-auto h-4 w-4 text-champagne" />
            <p className="font-numeric mt-1.5 text-base font-extrabold text-foreground">
              {formatWeight(recap.totalVolumeKg, unit)}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Volumen
            </p>
          </div>

          <div className="rounded-2xl border border-border/70 bg-secondary/50 p-3 text-center">
            <Dumbbell className="mx-auto h-4 w-4 text-emerald-500" />
            <p className="font-numeric mt-1.5 text-base font-extrabold text-foreground">
              {recap.totalSets}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Series ({recap.exercisesCount} ej.)
            </p>
          </div>
        </div>

        {/* Pico destacado: lista de PRs logrados en esta sesión */}
        {hasPrs && (
          <div className="space-y-2 rounded-2xl border border-champagne/35 bg-champagne-soft/40 p-3.5 dark:bg-champagne/10">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-champagne">
                <Award className="h-3.5 w-3.5" />
                Nuevas marcas personales
              </span>
              <Badge tone="gold" className="text-[10px]">
                PR
              </Badge>
            </div>
            <div className="space-y-1.5">
              {recap.prSets.slice(0, 4).map((pr, idx) => (
                <div
                  key={`${pr.exerciseNameEs}-${idx}`}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="truncate font-semibold text-foreground">
                    {pr.exerciseNameEs}
                  </span>
                  <span className="font-numeric shrink-0 font-bold text-champagne">
                    {pr.weightLabel} × {pr.reps}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Acciones finales claras */}
        <div className="flex flex-col gap-2 pt-1">
          <Button size="lg" className="w-full" onClick={onGoProgress}>
            <TrendingUp className="h-4 w-4" />
            Ver mi progreso y gráficos
          </Button>
          <Button
            size="default"
            variant="secondary"
            className="w-full"
            onClick={onGoHome}
          >
            Volver al inicio
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
