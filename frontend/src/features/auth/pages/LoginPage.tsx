import { CheckCircle2, Loader2, Moon, Sun } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '@/app/context/ThemeContext';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { SocialAuthButtons } from '@/features/auth/components/SocialAuthButtons';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ApiClientError } from '@/lib/api-client';

export function LoginPage() {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const resetSuccess = (location.state as { passwordReset?: boolean } | null)
    ?.passwordReset;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/inicio', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'No se pudo iniciar sesión. Intenta nuevamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-ambient-glow relative flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/80 text-muted-foreground shadow-sm backdrop-blur-md transition-colors hover:text-foreground"
      >
        {isDark ? <Sun className="h-4 w-4 text-champagne" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="mb-6 flex flex-col items-center text-center">
        <img
          src="/icons/icon-192.png"
          alt="Multideporte"
          className="mb-3 h-16 w-16 rounded-[20px] shadow-lg ring-1 ring-border/70"
        />
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-champagne">
          Fuerza · Cargas · Progreso
        </span>
        <h1 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-foreground">
          Multideporte
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Fuerza específica por deporte y registro de cargas en vivo
        </p>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Iniciar sesión</CardTitle>
          <CardDescription>
            Accede a tus rutinas, historial y estadísticas de progreso.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SocialAuthButtons mode="login" />
          <form onSubmit={handleSubmit} className="mt-3 space-y-4">
            {resetSuccess && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Contraseña restablecida con éxito. Inicia sesión con tu nueva clave.
                </span>
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-destructive/40 bg-destructive/15 px-3.5 py-2.5 text-sm font-medium text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Correo electrónico</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Contraseña</Label>
                <Link
                  to="/recuperar-contrasena"
                  className="text-xs font-semibold text-champagne hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Ingresando...
                </>
              ) : (
                'Entrar al gimnasio'
              )}
            </Button>

            <p className="pt-2 text-center text-sm text-muted-foreground">
              ¿Todavía no tienes cuenta?{' '}
              <Link
                to="/registro"
                className="font-semibold text-champagne hover:underline"
              >
                Crear cuenta gratis
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
