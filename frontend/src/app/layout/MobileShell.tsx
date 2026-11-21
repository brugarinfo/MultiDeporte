import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  ClipboardList,
  Dumbbell,
  LogOut,
  PlayCircle,
  UserCircle2,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { PwaInstallBanner } from '@/components/shared/PwaInstallBanner';
import { useAuth } from '@/features/auth/context/AuthContext';
import { apiRequest } from '@/lib/api-client';
import type { WorkoutSession } from '@/lib/types';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/rutinas', label: 'Rutinas', icon: ClipboardList },
  { to: '/entrenar', label: 'Entrenar', icon: PlayCircle },
  { to: '/ejercicios', label: 'Ejercicios', icon: Dumbbell },
  { to: '/progreso', label: 'Progreso', icon: BarChart3 },
  { to: '/perfil', label: 'Perfil', icon: UserCircle2 },
];

export function MobileShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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

  const handleLogout = async () => {
    await logout();
    navigate('/iniciar-sesion', { replace: true });
  };

  return (
    <div className="bg-ambient-glow min-h-screen text-foreground">
      {/* Cabecera minimalista translúcida */}
      <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/icons/icon-192.png"
              alt="Multideporte"
              className="h-9 w-9 rounded-2xl shadow-sm shadow-primary/25"
            />
            <div>
              <span className="block text-sm font-extrabold tracking-tight text-slate-900">
                Multideporte
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Hola, {user?.name.split(' ')[0]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeWorkout && (
              <button
                type="button"
                onClick={() => navigate('/entrenar')}
                className="flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-primary ring-1 ring-rose-200"
              >
                <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                En vivo
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              className="rounded-full bg-slate-100 p-2 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="mx-auto max-w-2xl px-4 pb-32 pt-4">
        <PwaInstallBanner />
        <Outlet />
      </main>

      {/* Barra inferior flotante estilo píldora (inspirada en el diseño moderno) */}
      <div className="pb-safe pointer-events-none fixed inset-x-0 bottom-3 z-30 px-4">
        <nav className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-full border border-slate-200/80 bg-white/95 p-1.5 shadow-[0_8px_30px_rgba(15,23,42,0.10)] backdrop-blur-md">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-bold transition-all',
                  isActive
                    ? 'bg-rose-50 text-primary'
                    : 'text-slate-400 hover:text-slate-700',
                )
              }
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
