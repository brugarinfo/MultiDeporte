import {
  CalendarClock,
  Check,
  FastForward,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/dialog';
import {
  WEEKDAYS_META,
  type AdaptiveScheduleResult,
} from '@/lib/adaptive-schedule';
import { cn } from '@/lib/utils';

export function AdaptiveScheduleSheet({
  open,
  onOpenChange,
  schedule,
  isStarting,
  onToggleTrainingDay,
  onToggleSkipToday,
  onDismissMissedRoutine,
  onResetWeek,
  onStartRoutine,
  onStartCombinedSession,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: AdaptiveScheduleResult;
  isStarting: boolean;
  onToggleTrainingDay: (weekdayIndex: number) => void;
  onToggleSkipToday: () => void;
  onDismissMissedRoutine: (routineId: string) => void;
  onResetWeek: () => void;
  onStartRoutine: (routineId: string) => void;
  onStartCombinedSession: () => void;
}) {
  const canCombine = schedule.pendingRoutines.length >= 2;

  return (
    <ModalDialog
      variant="sheet"
      open={open}
      onOpenChange={onOpenChange}
      title="Planificador Adaptativo"
      description="Si faltas un día, recuperamos tu rutina pendiente o reestructuramos el resto de la semana automáticamente."
    >
      <div className="space-y-5">
        {/* Selector de días habituales de gimnasio */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
              Tus días habituales de gimnasio
            </span>
            <span className="font-numeric text-xs font-bold text-champagne">
              {schedule.trainingDays.length}{' '}
              {schedule.trainingDays.length === 1 ? 'día' : 'días'}/sem
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS_META.map((day) => {
              const active = schedule.trainingDays.includes(day.index);
              return (
                <button
                  key={day.index}
                  type="button"
                  onClick={() => onToggleTrainingDay(day.index)}
                  className={cn(
                    'flex h-10 flex-col items-center justify-center rounded-2xl border text-xs font-bold transition-all active:scale-95',
                    active
                      ? 'border-champagne bg-champagne text-champagne-foreground shadow-sm'
                      : 'border-border bg-secondary/50 text-muted-foreground hover:text-foreground',
                  )}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Toca los días en que sueles ir. Si alguno queda sin completar, pasará automáticamente a tu próxima ida al gym.
          </p>
        </div>

        {/* Vista de la semana reestructurada */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
              Cómo queda tu semana
            </span>
            {schedule.wasRestructured && (
              <Badge tone="glacier" className="text-[10px]">
                Reestructurada
              </Badge>
            )}
          </div>

          <div className="space-y-2">
            {schedule.days
              .filter(
                (slot) =>
                  slot.assignedRoutine !== null ||
                  slot.status === 'MISSED' ||
                  slot.isToday,
              )
              .map((slot) => (
                <div
                  key={slot.dateKey}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5',
                    slot.status === 'RECOVER_TODAY'
                      ? 'border-champagne/50 bg-champagne-soft/60 dark:bg-champagne/15'
                      : slot.status === 'MISSED'
                        ? 'border-amber-500/35 bg-amber-500/10'
                        : slot.status === 'COMPLETED'
                          ? 'border-emerald-500/30 bg-emerald-500/10'
                          : 'border-border/70 bg-secondary/40',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        'font-numeric flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold',
                        slot.status === 'COMPLETED'
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : slot.status === 'RECOVER_TODAY' ||
                              slot.status === 'TODAY_SCHEDULED'
                            ? 'bg-champagne text-champagne-foreground'
                            : 'bg-secondary text-foreground',
                      )}
                    >
                      {slot.status === 'COMPLETED' ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        slot.assignedLetter ?? slot.short
                      )}
                    </span>

                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        {slot.isToday ? `HOY · ${slot.full}` : `${slot.full} ${slot.dayNum}`}
                      </p>
                      <p className="truncate text-xs font-bold text-foreground">
                        {slot.status === 'MISSED' && slot.isSkippedManually
                          ? 'Reprogramado · Hoy no entrenas'
                          : slot.status === 'MISSED'
                            ? `Faltaste (${slot.assignedRoutine?.name ?? 'Sesión'})`
                            : slot.assignedRoutine
                              ? slot.assignedRoutine.name
                              : 'Día de descanso / recuperación'}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {slot.status === 'COMPLETED' && (
                      <Badge tone="secondary" className="text-[10px]">
                        Hecho
                      </Badge>
                    )}
                    {slot.status === 'RECOVER_TODAY' && (
                      <Badge tone="gold" className="text-[10px]">
                        Recuperar hoy
                      </Badge>
                    )}
                    {slot.status === 'RESCHEDULED' && (
                      <Badge tone="glacier" className="text-[10px]">
                        Movido
                      </Badge>
                    )}
                    {slot.status === 'MISSED' && (
                      <Badge tone="danger" className="text-[10px]">
                        Faltó
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Acciones inteligentes */}
        <div className="space-y-2.5 border-t border-border pt-4">
          {schedule.todayRoutine && !schedule.todaySkippedManually && (
            <Button
              size="lg"
              className="w-full"
              disabled={isStarting}
              onClick={() => {
                onOpenChange(false);
                onStartRoutine(schedule.todayRoutine!.id);
              }}
            >
              {isStarting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4 fill-current" />
              )}
              {schedule.todayIsRecovery
                ? `Hacer hoy rutina faltada (${schedule.todayRoutineLetter})`
                : `Iniciar rutina de hoy (${schedule.todayRoutineLetter})`}
            </Button>
          )}

          {canCombine && (
            <Button
              size="default"
              variant="secondary"
              className="w-full border-glacier/35 text-foreground hover:border-glacier"
              disabled={isStarting}
              onClick={() => {
                onOpenChange(false);
                onStartCombinedSession();
              }}
            >
              <Layers className="h-4 w-4 text-glacier" />
              Comprimir pendientes en 1 sesión hoy
            </Button>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button
              size="sm"
              variant="outline"
              onClick={onToggleSkipToday}
              className="w-full"
            >
              <CalendarClock className="h-3.5 w-3.5 text-champagne" />
              {schedule.todaySkippedManually
                ? 'Sí voy hoy al gym'
                : 'Hoy no pude ir (mover)'}
            </Button>

            {schedule.todayIsRecovery && schedule.todayRoutine ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onDismissMissedRoutine(schedule.todayRoutine!.id)}
                className="w-full"
              >
                <FastForward className="h-3.5 w-3.5 text-muted-foreground" />
                Saltar falta y seguir
              </Button>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                onClick={onResetWeek}
                className="w-full text-muted-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restablecer semana
              </Button>
            )}
          </div>

          <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[11px] text-muted-foreground">
            <Sparkles className="h-3 w-3 text-champagne" />
            Al completar tu sesión, la semana se reajusta en tiempo real.
          </p>
        </div>
      </div>
    </ModalDialog>
  );
}
