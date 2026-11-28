import { useQuery } from '@tanstack/react-query';
import { Info, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '@/lib/api-client';

interface OAuthProvidersResponse {
  data: {
    supabaseUrl: string | null;
    google: boolean;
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

export function SocialAuthButtons({
  mode = 'login',
}: {
  mode?: 'login' | 'register';
}) {
  const [redirecting, setRedirecting] = useState(false);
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

  const handleGoogleSignIn = () => {
    setSetupHint(null);

    if (!providers?.supabaseUrl) {
      setSetupHint(
        'El acceso con Google requiere configurar SUPABASE_URL y SUPABASE_ANON_KEY en el servidor.',
      );
      return;
    }

    if (!providers.google) {
      setSetupHint(
        'Falta activar el proveedor Google en Supabase (Authentication → Providers → Google). En cuanto pegues tu Client ID y Client Secret, funcionará al instante.',
      );
      return;
    }

    setRedirecting(true);
    const redirectTo = `${window.location.origin}/auth/callback`;
    const authorizeUrl = `${providers.supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
    window.location.assign(authorizeUrl);
  };

  const label =
    mode === 'register' ? 'Registrarse con Google' : 'Continuar con Google';

  return (
    <div className="space-y-3">
      <button
        type="button"
        disabled={redirecting}
        onClick={handleGoogleSignIn}
        className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-border bg-secondary/75 px-4 text-sm font-bold text-foreground transition-all hover:border-champagne/50 hover:bg-secondary active:scale-[0.98] disabled:opacity-50"
      >
        {redirecting ? (
          <Loader2 className="h-4 w-4 animate-spin text-champagne" />
        ) : (
          <GoogleIcon />
        )}
        <span>{label}</span>
      </button>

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
