import { useQuery } from '@tanstack/react-query';
import { Info, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '@/lib/api-client';

interface OAuthProvidersResponse {
  data: {
    supabaseUrl: string | null;
    google: boolean;
    apple: boolean;
  };
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.51 5.51 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.4v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.39 14.33a7.2 7.2 0 0 1 0-4.66V6.57H1.4a12 12 0 0 0 0 10.86l3.99-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.4 6.57l3.99 3.1A7.15 7.15 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0 fill-current"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M16.37 12.64c-.02-2.13 1.74-3.16 1.82-3.21-1-1.46-2.55-1.65-3.1-1.68-1.31-.13-2.57.78-3.24.78-.67 0-1.7-.76-2.8-.74-1.44.02-2.77.84-3.51 2.13-1.5 2.6-.38 6.45 1.08 8.56.71 1.03 1.56 2.19 2.68 2.15 1.07-.04 1.48-.69 2.78-.69 1.3 0 1.66.69 2.8.67 1.16-.02 1.89-1.05 2.6-2.08.82-1.19 1.15-2.34 1.17-2.4-.03-.01-2.25-.86-2.28-3.49Zm-2.14-6.37c.59-.72.99-1.71.88-2.71-.85.03-1.88.57-2.49 1.28-.54.63-1.02 1.64-.89 2.61.95.07 1.91-.48 2.5-1.18Z" />
    </svg>
  );
}

export function SocialAuthButtons({
  mode = 'login',
}: {
  mode?: 'login' | 'register';
}) {
  const [redirecting, setRedirecting] = useState<'google' | 'apple' | null>(null);
  const [setupHint, setSetupHint] = useState<string | null>(null);

  const { data: providers } = useQuery({
    queryKey: ['oauth-providers'],
    queryFn: async () => {
      const res = await apiRequest<OAuthProvidersResponse>(
        '/auth/oauth/providers',
        { skipRefresh: true },
      );
      return res.data;
    },
    staleTime: 60_000,
    retry: false,
  });

  const startProviderFlow = (provider: 'google' | 'apple') => {
    setSetupHint(null);
    const label = provider === 'google' ? 'Google' : 'Apple';

    if (!providers?.supabaseUrl) {
      setSetupHint(
        `El acceso con ${label} requiere configurar SUPABASE_URL y SUPABASE_ANON_KEY en el servidor.`,
      );
      return;
    }

    const enabled =
      provider === 'google' ? providers.google : providers.apple;

    if (!enabled) {
      setSetupHint(
        `Falta activar el proveedor ${label} en Supabase (Authentication → Providers → ${label}). En cuanto lo actives con tu Client ID/Secret, este botón funcionará al instante.`,
      );
      return;
    }

    setRedirecting(provider);
    const redirectTo = `${window.location.origin}/auth/callback`;
    const authorizeUrl = `${providers.supabaseUrl}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(redirectTo)}`;
    window.location.assign(authorizeUrl);
  };

  const verb = mode === 'register' ? 'Registrarse con' : 'Continuar con';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={redirecting !== null}
          onClick={() => startProviderFlow('google')}
          className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-bold text-foreground transition-all hover:border-champagne/50 hover:bg-secondary active:scale-[0.98] disabled:opacity-50"
        >
          {redirecting === 'google' ? (
            <Loader2 className="h-4 w-4 animate-spin text-champagne" />
          ) : (
            <GoogleIcon />
          )}
          <span>{verb} Google</span>
        </button>

        <button
          type="button"
          disabled={redirecting !== null}
          onClick={() => startProviderFlow('apple')}
          className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-border bg-secondary/70 px-4 text-xs font-bold text-foreground transition-all hover:border-champagne/50 hover:bg-secondary active:scale-[0.98] disabled:opacity-50"
        >
          {redirecting === 'apple' ? (
            <Loader2 className="h-4 w-4 animate-spin text-champagne" />
          ) : (
            <AppleIcon />
          )}
          <span>{verb} Apple</span>
        </button>
      </div>

      {setupHint && (
        <div className="flex items-start gap-2 rounded-2xl border border-champagne/40 bg-champagne-soft/60 px-3.5 py-2.5 text-xs leading-relaxed text-foreground dark:bg-champagne/15">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
          <span>{setupHint}</span>
        </div>
      )}

      <div className="relative py-1">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border/80" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-card px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            o con tu correo
          </span>
        </div>
      </div>
    </div>
  );
}
