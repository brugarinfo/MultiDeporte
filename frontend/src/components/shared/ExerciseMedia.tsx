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
          'flex flex-col items-center justify-center gap-1 rounded-2xl bg-slate-100 text-slate-400',
          className,
        )}
      >
        <Dumbbell className="h-6 w-6 text-slate-400" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl bg-white',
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
