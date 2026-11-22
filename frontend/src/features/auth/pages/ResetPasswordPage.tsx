import { ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') ?? '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('El enlace no contiene un token válido. Solicita uno nuevo.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: { token, newPassword },
        skipRefresh: true,
      });
      navigate('/iniciar-sesion', {
        replace: true,
        state: { passwordReset: true },
      });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo actualizar tu contraseña.',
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
          Nueva contraseña
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Por seguridad cerraremos todas tus sesiones anteriores al guardar
        </p>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Restablecer contraseña</CardTitle>
          <CardDescription>
            Elige una contraseña segura de al menos 8 caracteres con mayúscula, minúscula y número.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-2xl border border-destructive/40 bg-destructive/15 px-3.5 py-2.5 text-sm font-medium text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="new-password">Nueva contraseña</Label>
              <Input
                id="new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres, mayúscula y número"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirmar nueva contraseña</Label>
              <Input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Repite tu nueva contraseña"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={submitting || !token}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Actualizando clave...
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  Guardar nueva contraseña
                </>
              )}
            </Button>

            <p className="pt-2 text-center text-sm text-muted-foreground">
              <Link
                to="/recuperar-contrasena"
                className="inline-flex items-center gap-1 font-semibold text-champagne hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Solicitar otro enlace
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
