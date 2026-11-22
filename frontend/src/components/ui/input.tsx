import { forwardRef, type InputHTMLAttributes, type LabelHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function Input({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-11 w-full rounded-2xl border border-border bg-surface/60 px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-champagne/60 focus:bg-card focus:outline-none focus:ring-2 focus:ring-champagne/20 disabled:opacity-50 dark:bg-surface-elevated/60 dark:focus:bg-surface',
        className,
      )}
      {...props}
    />
  );
});

export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        'block text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}
