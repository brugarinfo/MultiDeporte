import { Slot } from '@radix-ui/react-slot';
import { type VariantProps, cva } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const styles = cva(
  'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-sm shadow-primary/25 hover:brightness-105',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-slate-200/80',
        outline:
          'border border-border bg-white text-foreground hover:bg-slate-50',
        ghost: 'text-foreground hover:bg-slate-100',
        destructive:
          'bg-destructive text-destructive-foreground shadow-sm hover:brightness-105',
      },
      size: {
        default: 'h-11 px-4 text-sm',
        sm: 'h-9 px-3.5 text-xs rounded-xl',
        lg: 'h-12 px-6 text-base rounded-2xl',
        icon: 'h-10 w-10 rounded-xl',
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
