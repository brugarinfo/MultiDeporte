import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'primary' | 'secondary' | 'outline' | 'gold' | 'danger';

const TONE_MAP: Record<BadgeTone, string> = {
  primary: 'bg-rose-50 text-primary border-rose-200/80',
  secondary: 'bg-slate-100 text-slate-700 border-transparent',
  outline: 'bg-white text-slate-600 border-slate-200',
  gold: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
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
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        TONE_MAP[tone],
        className,
      )}
      {...props}
    />
  );
}
