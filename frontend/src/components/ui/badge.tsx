import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'primary' | 'secondary' | 'outline' | 'gold' | 'glacier' | 'danger';

const TONE_MAP: Record<BadgeTone, string> = {
  primary:
    'bg-champagne-soft text-champagne border-champagne/30 dark:bg-champagne/15 dark:text-champagne dark:border-champagne/35',
  secondary:
    'bg-secondary text-secondary-foreground border-border/60',
  outline:
    'bg-transparent text-muted-foreground border-border',
  gold:
    'bg-champagne-soft text-champagne border-champagne/35 dark:bg-champagne/20 dark:text-champagne dark:border-champagne/40',
  glacier:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-glacier/15 dark:text-glacier dark:border-glacier/30',
  danger:
    'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/60',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({
  className,
  tone = 'primary',
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        TONE_MAP[tone],
        className,
      )}
      {...props}
    />
  );
}
