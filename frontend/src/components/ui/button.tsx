import { Slot } from '@radix-ui/react-slot';
import { type VariantProps, cva } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const styles = cva(
  'inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45 disabled:pointer-events-none active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_4px_18px_rgba(226,183,116,0.22)] dark:shadow-[0_4px_20px_rgba(226,183,116,0.22)] hover:brightness-105',
        champagne:
          'bg-champagne text-champagne-foreground shadow-[0_4px_16px_rgba(200,155,83,0.25)] hover:brightness-105',
        secondary:
          'bg-secondary text-secondary-foreground border border-border/80 hover:bg-surface-elevated',
        outline:
          'border border-border bg-card text-foreground hover:bg-secondary/70',
        ghost: 'text-foreground hover:bg-secondary/70',
        destructive:
          'bg-destructive/15 text-destructive border border-destructive/30 hover:bg-destructive/25',
      },
      size: {
        default: 'h-11 px-5 text-sm',
        sm: 'h-9 px-3.5 text-xs',
        lg: 'h-12 px-6 text-sm font-bold',
        icon: 'h-10 w-10 rounded-2xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof styles> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ className, variant, size, asChild, ...props }, ref) {
    const Element = asChild ? Slot : 'button';
    return (
      <Element
        ref={ref}
        className={cn(styles({ variant, size }), className)}
        {...props}
      />
    );
  },
);
