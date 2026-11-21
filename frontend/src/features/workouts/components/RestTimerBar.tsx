import { Minus, Pause, Play, Plus, Timer, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { formatClock } from '@/lib/utils';

function playTimerBeep(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.value = 0.12;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // El navegador puede bloquear audio sin interacción previa
  }
}

export function RestTimerBar({
  secondsLeft,
  totalSeconds,
  isRunning,
  onTick,
  onAdjust,
  onToggle,
  onClose,
}: {
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  onTick: () => void;
  onAdjust: (delta: number) => void;
  onToggle: () => void;
  onClose: () => void;
}) {
  const beepedRef = useRef(false);

  useEffect(() => {
    if (!isRunning || secondsLeft <= 0) return;
    beepedRef.current = false;
    const interval = window.setInterval(() => {
      onTick();
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, secondsLeft, onTick]);

  useEffect(() => {
    if (secondsLeft === 0 && totalSeconds > 0 && !beepedRef.current) {
      beepedRef.current = true;
      playTimerBeep();
    }
  }, [secondsLeft, totalSeconds]);

  if (totalSeconds <= 0) return null;

  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)),
  );
  const finished = secondsLeft === 0;

  return (
    <div className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md overflow-hidden rounded-2xl border border-rose-200 bg-white/95 shadow-xl backdrop-blur-md">
      <div
        className="h-1 bg-primary transition-all duration-500"
        style={{ width: `${progressPct}%` }}
      />
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              finished
                ? 'bg-amber-100 text-amber-600'
                : 'bg-rose-50 text-primary'
            }`}
          >
            <Timer className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {finished ? '¡Descanso listo!' : 'Descanso'}
            </p>
            <p className="text-lg font-extrabold tabular-nums text-slate-900">
              {formatClock(secondsLeft)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="h-8 px-2"
            onClick={() => onAdjust(-15)}
          >
            <Minus className="h-3 w-3" />
            15s
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="h-8 px-2"
            onClick={() => onAdjust(15)}
          >
            <Plus className="h-3 w-3" />
            15s
          </Button>
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="h-8 w-8"
            onClick={onToggle}
            title={isRunning ? 'Pausar' : 'Reanudar'}
          >
            {isRunning ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            onClick={onClose}
            title="Ocultar cronómetro"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
