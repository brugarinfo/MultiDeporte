import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function ModalDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  variant = 'modal',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  variant?: 'modal' | 'sheet';
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[3px]" />
        <DialogPrimitive.Content
          className={cn(
            variant === 'sheet'
              ? 'fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] border-t border-border bg-card px-5 pb-8 pt-3 text-card-foreground shadow-2xl focus:outline-none'
              : 'fixed inset-x-3 top-1/2 z-50 mx-auto max-h-[88vh] w-auto max-w-lg -translate-y-1/2 overflow-y-auto rounded-3xl border border-border bg-card p-5 text-card-foreground shadow-2xl focus:outline-none',
            className,
          )}
        >
          {variant === 'sheet' && (
            <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-border" />
          )}
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <DialogPrimitive.Title className="font-display text-lg font-extrabold tracking-tight text-foreground">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-0.5 text-xs text-muted-foreground">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Cerrar"
              className="rounded-full bg-secondary p-1.5 text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
