import { Dumbbell } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface ExerciseMediaProps {
  mediaUrl: string;
  hasMedia?: boolean;
  alt: string;
  className?: string;
}

export function ExerciseMedia({
  mediaUrl,
  hasMedia = true,
  alt,
  className,
}: ExerciseMediaProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [mediaUrl, hasMedia]);

  if (!hasMedia || hasError || !mediaUrl) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-1 rounded-2xl border border-border/60 bg-secondary text-muted-foreground',
          className,
        )}
      >
        <Dumbbell className="h-5 w-5 text-champagne" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-border/40 bg-white',
        className,
      )}
    >
      <img
        src={mediaUrl}
        alt={alt}
        loading="lazy"
        onError={() => setHasError(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}
