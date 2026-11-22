import { ArrowLeft, CheckCircle2, ExternalLink, Loader2, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { ApiClientError, apiRequest } from '@/lib/api-client';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        message: string;
        data?: { devResetUrl?: string };
      }>('/auth/forgot-password', {
        method: 'POST',
        body: { email },
        skipRefresh: true,
      });
      setSentMessage(res.message);
      setDevResetUrl(res.data?.devResetUrl ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo procesar la solicitud. Intenta nuevamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-ambient-glow flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <img
          src="/icons/icon-192.png"
          alt="Multideporte"
          className="mb-3 h-16 w-16 rounded-[20px] shadow-lg ring-1 ring-border/70"
        />
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Recuperar acceso
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Te enviaremos un enlace seguro de un solo uso para crear una nueva clave
        </p>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>¿Olvidaste tu contraseña?</CardTitle>
          <CardDescription>
            Ingresa el correo asociado a tu cuenta. El enlace expira en 30 minutos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sentMessage ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/15 p-3.5 text-sm text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{sentMessage}</span>
              </div>

              {devResetUrl && (
                <div className="space-y-2 rounded-2xl border border-champagne/40 bg-champagne-soft/60 p-3.5 text-xs text-foreground dark:bg-champagne/15">
                  <p className="font-bold text-champagne">
                    Modo desarrollo local (sin SMTP configurado):
                  </p>
                  <p className="text-muted-foreground">
                    Puedes abrir directamente el enlace generado para probar el flujo:
                  </p>
                  <a
                    href={devResetUrl}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:brightness-105"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir enlace de recuperación
                  </a>
                </div>
              )}

              <Link
                to="/iniciar-sesion"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-secondary py-3 text-sm font-bold text-foreground hover:bg-surface-elevated"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver a iniciar sesión
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-2xl border border-destructive/40 bg-destructive/15 px-3.5 py-2.5 text-sm font-medium text-destructive">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="recovery-email">Correo electrónico</Label>
                <Input
                  id="recovery-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enviando enlace...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4" />
                    Enviar enlace de recuperación
                  </>
                )}
              </Button>

              <p className="pt-2 text-center text-sm text-muted-foreground">
                <Link
                  to="/iniciar-sesion"
                  className="inline-flex items-center gap-1 font-semibold text-champagne hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Volver a iniciar sesión
                </Link>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
