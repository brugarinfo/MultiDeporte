import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ApiClientError } from '@/lib/api-client';

export function OAuthCallbackPage() {
  const { exchangeOAuthToken } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const processedRef = useRef(false);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    const hashParams = new URLSearchParams(
      window.location.hash.replace(/^#/, ''),
    );
    const searchParams = new URLSearchParams(window.location.search);

    const errorDesc =
      hashParams.get('error_description') ||
      searchParams.get('error_description') ||
      hashParams.get('error') ||
      searchParams.get('error');

    const accessToken =
      hashParams.get('access_token') || searchParams.get('access_token');

    // Limpiar el token de la barra de direcciones inmediatamente por seguridad
    if (window.location.hash || window.location.search) {
      window.history.replaceState({}, document.title, '/auth/callback');
    }

    if (errorDesc) {
      setError(decodeURIComponent(errorDesc));
      return;
    }

    if (!accessToken) {
      setError(
        'No se recibió una sesión válida del proveedor externo. Intenta iniciar sesión nuevamente.',
      );
      return;
    }

    exchangeOAuthToken(accessToken)
      .then(() => {
        navigate('/inicio', { replace: true });
      })
      .catch((err) => {
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'No se pudo completar el inicio de sesión con tu cuenta externa.',
        );
      });
  }, [exchangeOAuthToken, navigate]);

  return (
    <div className="bg-ambient-glow flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          {error ? (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-lg font-extrabold text-foreground">
                  No se pudo iniciar sesión
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {error}
                </p>
              </div>
              <Link
                to="/iniciar-sesion"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Volver al acceso
              </Link>
            </>
          ) : (
            <>
              <Loader2 className="h-8 w-8 animate-spin text-champagne" />
              <div>
                <h1 className="font-display text-base font-bold text-foreground">
                  Validando tu cuenta...
                </h1>
                <p className="mt-1 text-xs text-muted-foreground">
                  Guardando sesión persistente para tu dispositivo
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
