import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  ClipboardList,
  Dumbbell,
  Flame,
  Moon,
  Sun,
  UserCircle2,
} from 'lucide-react';
import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '@/app/context/ThemeContext';
import { PwaInstallBanner } from '@/components/shared/PwaInstallBanner';
import { useAuth } from '@/features/auth/context/AuthContext';
import { apiRequest } from '@/lib/api-client';
import type { AnalyticsSummary, WorkoutSession } from '@/lib/types';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/inicio', label: 'Entreno', icon: Flame },
  { to: '/rutinas', label: 'Rutinas', icon: ClipboardList },
  { to: '/ejercicios', label: 'Ejercicios', icon: Dumbbell },
  { to: '/progreso', label: 'Progreso', icon: BarChart3 },
  { to: '/perfil', label: 'Perfil', icon: UserCircle2 },
];

const ROUTE_TITLES: Record<string, string> = {
  '/inicio': 'Entrenamiento',
  '/rutinas': 'Rutinas',
  '/ejercicios': 'Ejercicios',
  '/progreso': 'Progreso',
  '/perfil': 'Perfil',
  '/entrenar': 'Sesión Activa',
};

export function MobileShell() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  const { data: activeWorkout } = useQuery({
    queryKey: ['active-workout'],
    queryFn: async () => {
      const res = await apiRequest<{ data: WorkoutSession | null }>(
        '/workouts/active',
      );
      return res.data;
    },
    staleTime: 15_000,
  });

  const { data: summary } = useQuery({
    queryKey: ['analytics-summary'],
    queryFn: async () => {
      const res = await apiRequest<{ data: AnalyticsSummary }>(
        '/analytics/summary',
      );
      return res.data;
    },
    staleTime: 60_000,
  });

  const isLiveWorkoutRoute = location.pathname.startsWith('/entrenar');
  const firstName = user?.name.split(' ')[0] ?? 'Atleta';
  const initials = (user?.name ?? 'A')
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const pageTitle =
    ROUTE_TITLES[location.pathname] ??
    (location.pathname.startsWith('/rutinas') ? 'Rutinas' : 'Multideporte');

  const recentCount = summary?.workoutsLast7Days ?? 0;

  return (
    <div className="bg-ambient-glow min-h-screen text-foreground transition-colors duration-200">
      {/* Cabecera Aura Fit Pro */}
      <header className="pt-safe sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-2 px-4">
          <button
            type="button"
            onClick={() => navigate('/inicio')}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <img
              src="/icons/icon-192.png"
              alt="Multideporte"
              className="h-9 w-9 shrink-0 rounded-xl shadow-sm ring-1 ring-border/70"
            />
            <div className="min-w-0">
              <span className="block truncate text-[11px] font-medium text-muted-foreground">
                ¡Hola, {firstName}!
              </span>
              <span className="font-display block truncate text-[17px] font-bold leading-tight tracking-tight text-foreground">
                {pageTitle}
              </span>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            {activeWorkout && !isLiveWorkoutRoute ? (
              <button
                type="button"
                onClick={() => navigate('/entrenar')}
                className="flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                En vivo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/progreso')}
                className="flex items-center gap-1.5 rounded-full border border-border/80 bg-secondary/90 px-3 py-1.5 shadow-sm transition-colors hover:border-champagne/40"
              >
                <Flame className="h-3.5 w-3.5 fill-champagne text-champagne" />
                <span className="font-numeric text-[11px] font-bold uppercase tracking-wider text-champagne">
                  {recentCount} {recentCount === 1 ? 'DÍA' : 'DÍAS'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-secondary/80 text-muted-foreground transition-colors hover:text-foreground"
            >
              {isDark ? <Sun className="h-4 w-4 text-champagne" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigate('/perfil')}
              aria-label="Ir a perfil"
              className="font-display flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-primary-foreground ring-2 ring-champagne/40 transition-transform active:scale-95"
            >
              {initials || 'A'}
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main
        className={cn(
          'mx-auto max-w-2xl px-4 pt-4',
          isLiveWorkoutRoute ? 'pb-36' : 'pb-28',
        )}
      >
        <PwaInstallBanner />
        <Outlet />
      </main>

      {/* Navegación inferior fija estilo Aura Fit Pro */}
      <nav
        aria-label="Navegación principal"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-card/92 backdrop-blur-xl dark:bg-[#101319]/92"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-5 px-2 pt-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const isActiveCustom =
              to === '/inicio' && location.pathname.startsWith('/entrenar');

            return (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => {
                  const active = isActive || isActiveCustom;
                  return cn(
                    'flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[10px] font-semibold transition-all',
                    active
                      ? 'text-champagne'
                      : 'text-muted-foreground hover:text-foreground',
                  );
                }}
              >
                {({ isActive }) => {
                  const active = isActive || isActiveCustom;
                  return (
                    <>
                      <span
                        className={cn(
                          'flex h-7 w-10 items-center justify-center rounded-full transition-colors',
                          active && 'bg-champagne-soft dark:bg-champagne/15',
                        )}
                      >
                        <Icon className={cn('h-[19px] w-[19px]', active && 'stroke-[2.4]')} />
                      </span>
                      <span className={cn(active && 'font-bold')}>{label}</span>
                    </>
                  );
                }}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
