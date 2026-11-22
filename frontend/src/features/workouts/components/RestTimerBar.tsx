import { FastForward, Pause, Play, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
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

  const finished = secondsLeft === 0;
  const ratio = Math.min(1, Math.max(0, secondsLeft / totalSeconds));
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div className="fixed inset-x-4 bottom-20 z-40 mx-auto max-w-lg rounded-3xl border border-champagne/40 bg-card/95 p-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.28)] backdrop-blur-xl dark:bg-[#191c22]/95">
      <div className="flex items-center gap-3.5">
        {/* Anillo circular SVG */}
        <div className="relative flex h-[74px] w-[74px] shrink-0 items-center justify-center">
          <svg className="h-[74px] w-[74px] -rotate-90" viewBox="0 0 76 76">
            <circle
              cx="38"
              cy="38"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              className="text-secondary"
            />
            <circle
              cx="38"
              cy="38"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="text-champagne transition-all duration-500"
            />
          </svg>
          <div className="absolute text-center">
            <span className="font-numeric block text-sm font-extrabold leading-none text-foreground">
              {formatClock(secondsLeft)}
            </span>
            <span className="mt-0.5 block text-[8px] font-bold uppercase tracking-wider text-champagne">
              {finished ? 'LISTO' : 'DESCANSO'}
            </span>
          </div>
        </div>

        {/* Estado y botones rápidos */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-champagne">
                {finished ? '¡Recuperación completa!' : 'Recuperando ATP'}
              </p>
              <p className="text-xs text-muted-foreground">
                {finished
                  ? 'Listo para tu siguiente serie'
                  : 'Prepara tu carga y respiración'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggle}
              aria-label={isRunning ? 'Pausar descanso' : 'Reanudar descanso'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-secondary text-foreground transition-colors hover:border-champagne/50"
            >
              {isRunning ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onAdjust(15)}
              className="flex h-8 items-center justify-center gap-1 rounded-xl border border-border/80 bg-secondary/80 text-xs font-semibold text-foreground transition-colors hover:border-champagne/40"
            >
              <Plus className="h-3 w-3 text-champagne" />
              15s
            </button>
            <button
              type="button"
              onClick={() => onAdjust(30)}
              className="flex h-8 items-center justify-center gap-1 rounded-xl border border-border/80 bg-secondary/80 text-xs font-semibold text-foreground transition-colors hover:border-champagne/40"
            >
              <Plus className="h-3 w-3 text-champagne" />
              30s
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 items-center justify-center gap-1 rounded-xl border border-champagne/30 bg-champagne-soft text-xs font-bold text-champagne transition-colors hover:brightness-105 dark:bg-champagne/15"
            >
              Saltar
              <FastForward className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
