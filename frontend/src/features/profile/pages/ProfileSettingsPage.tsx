import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  LogOut,
  Moon,
  Save,
  Sparkles,
  Sun,
  Trophy,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/app/context/ThemeContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/input';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ApiClientError, apiRequest } from '@/lib/api-client';
import type {
  AnalyticsSummary,
  ExperienceLevel,
  SportCatalogResponse,
  SportProfile,
  SportType,
  TrainingGoal,
  WeightUnit,
} from '@/lib/types';
import { cn } from '@/lib/utils';

const DURATION_OPTIONS = [30, 45, 60, 75, 90];

export function ProfileSettingsPage() {
  const { user, updateLocalProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const { data: catalog } = useQuery({
    queryKey: ['sports-catalog'],
    queryFn: async () => {
      const res = await apiRequest<{ data: SportCatalogResponse }>(
        '/catalog/sports',
      );
      return res.data;
    },
    staleTime: 1000 * 60 * 30,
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

  const [primarySport, setPrimarySport] = useState<SportType>(
    user?.profile?.primarySport ?? 'BODYBUILDING',
  );
  const [daysPerWeek, setDaysPerWeek] = useState<number>(
    user?.profile?.daysPerWeek ?? 3,
  );
  const [sessionDurationMin, setSessionDurationMin] = useState<number>(
    user?.profile?.sessionDurationMin ?? 60,
  );
  const [goal, setGoal] = useState<TrainingGoal>(
    user?.profile?.goal ?? 'GENERAL_FITNESS',
  );
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    user?.profile?.experienceLevel ?? 'INTERMEDIATE',
  );
  const [preferredUnit, setPreferredUnit] = useState<WeightUnit>(
    user?.profile?.preferredUnit ?? 'KG',
  );
  const [sportsPickerOpen, setSportsPickerOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (user?.profile) {
      setPrimarySport(user.profile.primarySport);
      setDaysPerWeek(user.profile.daysPerWeek);
      setSessionDurationMin(user.profile.sessionDurationMin);
      setGoal(user.profile.goal);
      setExperienceLevel(user.profile.experienceLevel);
      setPreferredUnit(user.profile.preferredUnit);
    }
  }, [user?.profile]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest<{ message: string; data: SportProfile }>(
        '/profile',
        {
          method: 'PUT',
          body: {
            primarySport,
            daysPerWeek,
            sessionDurationMin,
            goal,
            experienceLevel,
            preferredUnit,
          },
        },
      );
      return res;
    },
    onSuccess: (res) => {
      updateLocalProfile(res.data);
      setFeedback({ type: 'success', text: res.message });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : 'No se pudo guardar tu perfil deportivo.',
      });
    },
  });

  const handleLogout = async () => {
    await logout();
    navigate('/iniciar-sesion', { replace: true });
  };

  const sportsByCategory = (catalog?.sports ?? []).reduce<
    Record<string, SportCatalogResponse['sports']>
  >((acc, item) => {
    const list = acc[item.category] ?? [];
    list.push(item);
    acc[item.category] = list;
    return acc;
  }, {});

  const selectedSportInfo = catalog?.sports.find(
    (s) => s.code === primarySport,
  );
  const selectedGoalInfo = catalog?.goals.find((g) => g.code === goal);
  const selectedLevelInfo = catalog?.levels.find(
    (l) => l.code === experienceLevel,
  );

  const initials = (user?.name ?? 'A')
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const weeklyDone = summary?.workoutsLast7Days ?? 0;
  const weeklyPct = Math.min(
    100,
    Math.round((weeklyDone / Math.max(1, daysPerWeek)) * 100),
  );

  return (
    <div className="space-y-5">
      {/* Tarjeta de identidad del atleta estilo Aura Fit Pro */}
      <Card className="space-y-4 p-4">
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            <div className="font-display flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-xl font-extrabold text-primary-foreground ring-2 ring-champagne/40">
              {initials || 'A'}
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-card bg-champagne text-champagne-foreground">
              <Trophy className="h-3 w-3" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display truncate text-lg font-extrabold text-foreground">
                {user?.name ?? 'Atleta'}
              </h1>
              <Badge tone="gold" className="text-[10px] uppercase">
                Atleta Pro
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {selectedLevelInfo?.label ?? 'Intermedio'} · {user?.email}
            </p>
          </div>
        </div>

        {/* 3 métricas del perfil */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-border/60 bg-secondary/50 p-2.5 text-center">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
              Deporte
            </p>
            <p className="font-display mt-0.5 truncate text-xs font-extrabold text-foreground">
              {selectedSportInfo?.label ?? primarySport}
            </p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-secondary/50 p-2.5 text-center">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
              Frecuencia
            </p>
            <p className="font-numeric mt-0.5 text-xs font-extrabold text-champagne">
              {daysPerWeek}d · {sessionDurationMin}m
            </p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-secondary/50 p-2.5 text-center">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
              Objetivo
            </p>
            <p className="font-display mt-0.5 truncate text-xs font-extrabold text-foreground">
              {selectedGoalInfo?.label ?? 'Fuerza'}
            </p>
          </div>
        </div>
      </Card>

      {/* Racha Semanal Activa */}
      <Card className="space-y-2.5 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-champagne-soft text-champagne dark:bg-champagne/15">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-foreground">
                Racha Semanal Activa
              </p>
              <p className="text-xs text-muted-foreground">
                {weeklyDone} de {daysPerWeek} sesiones completadas en los últimos 7 días
              </p>
            </div>
          </div>
          <span className="font-numeric text-base font-extrabold text-champagne">
            {weeklyPct}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-gradient-to-r from-champagne/80 to-champagne transition-all duration-500"
            style={{ width: `${Math.max(6, weeklyPct)}%` }}
          />
        </div>
      </Card>

      {feedback && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium',
            feedback.type === 'success'
              ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-destructive/40 bg-destructive/15 text-destructive',
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Tema de visualización (Modo Oscuro / Modo Claro) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Tema de visualización</CardTitle>
          <CardDescription className="text-xs">
            Cambia al instante entre Aura Oscuro (Obsidian) y Aura Claro (Luminous).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={cn(
                'flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-sm font-bold transition-all',
                theme === 'dark'
                  ? 'border-champagne bg-champagne-soft text-champagne shadow-sm dark:bg-champagne/20'
                  : 'border-border bg-secondary/50 text-muted-foreground hover:text-foreground',
              )}
            >
              <Moon className="h-4 w-4" />
              Modo Oscuro
            </button>

            <button
              type="button"
              onClick={() => setTheme('light')}
              className={cn(
                'flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-sm font-bold transition-all',
                theme === 'light'
                  ? 'border-champagne bg-champagne-soft text-champagne shadow-sm'
                  : 'border-border bg-secondary/50 text-muted-foreground hover:text-foreground',
              )}
            >
              <Sun className="h-4 w-4" />
              Modo Claro
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Selección de deporte principal (Divulgación progresiva #7 + Región común #12) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Deporte principal</CardTitle>
              <CardDescription className="text-xs">
                Orienta tu división semanal y selección automática de ejercicios.
              </CardDescription>
            </div>
            <Badge tone="gold" className="shrink-0">
              {selectedSportInfo?.label ?? primarySport}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {selectedSportInfo && (
            <div className="rounded-2xl border border-champagne/30 bg-champagne-soft/50 p-3 text-xs text-muted-foreground dark:bg-champagne/10">
              <span className="font-bold text-champagne">
                Enfoque para {selectedSportInfo.label}:{' '}
              </span>
              {selectedSportInfo.description}
            </div>
          )}

          <button
            type="button"
            onClick={() => setSportsPickerOpen((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-2xl border border-border bg-secondary/50 px-3.5 py-2.5 text-xs font-bold text-foreground transition-colors hover:border-champagne/40"
          >
            <span>
              {sportsPickerOpen
                ? 'Ocultar lista de deportes'
                : `Cambiar deporte (${catalog?.sports.length ?? 18} disciplinas)`}
            </span>
            {sportsPickerOpen ? (
              <ChevronUp className="h-4 w-4 text-champagne" />
            ) : (
              <ChevronDown className="h-4 w-4 text-champagne" />
            )}
          </button>

          {sportsPickerOpen && (
            <div className="space-y-4 pt-1">
              {Object.entries(sportsByCategory).map(([category, items]) => (
                <div key={category} className="space-y-2">
                  <Label>{category}</Label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {items.map((sport) => {
                      const active = primarySport === sport.code;
                      return (
                        <button
                          key={sport.code}
                          type="button"
                          onClick={() => {
                            setPrimarySport(sport.code);
                            setSportsPickerOpen(false);
                            setFeedback(null);
                          }}
                          className={cn(
                            'rounded-2xl border px-3 py-2.5 text-left text-sm font-semibold transition-all',
                            active
                              ? 'border-champagne bg-champagne-soft text-champagne shadow-sm dark:bg-champagne/20'
                              : 'border-border bg-secondary/40 text-foreground hover:bg-secondary',
                          )}
                        >
                          {sport.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Disponibilidad y duración */}
      <Card>
        <CardHeader>
          <CardTitle>Disponibilidad semanal</CardTitle>
          <CardDescription>
            Ajusta cuántos días y cuánto tiempo puedes entrenar por sesión.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>
              Días por semana ({daysPerWeek}{' '}
              {daysPerWeek === 1 ? 'día' : 'días'})
            </Label>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setDaysPerWeek(day)}
                  className={cn(
                    'font-numeric flex h-11 items-center justify-center rounded-2xl border text-sm font-bold transition-all',
                    daysPerWeek === day
                      ? 'border-champagne bg-primary text-primary-foreground shadow-sm'
                      : 'border-border bg-secondary/40 text-foreground hover:bg-secondary',
                  )}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Duración por sesión</Label>
            <div className="grid grid-cols-5 gap-2">
              {DURATION_OPTIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setSessionDurationMin(mins)}
                  className={cn(
                    'font-numeric rounded-2xl border py-2.5 text-sm font-bold transition-all',
                    sessionDurationMin === mins
                      ? 'border-champagne bg-champagne-soft text-champagne dark:bg-champagne/20'
                      : 'border-border bg-secondary/40 text-foreground hover:bg-secondary',
                  )}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Objetivo, Nivel y Unidades */}
      <Card>
        <CardHeader>
          <CardTitle>Objetivo, nivel y unidades</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>Objetivo principal</Label>
            <div className="grid grid-cols-2 gap-2">
              {(catalog?.goals ?? []).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setGoal(item.code)}
                  className={cn(
                    'rounded-2xl border px-3 py-2.5 text-left text-xs font-semibold transition-all sm:text-sm',
                    goal === item.code
                      ? 'border-champagne bg-champagne-soft text-champagne dark:bg-champagne/20'
                      : 'border-border bg-secondary/40 text-foreground hover:bg-secondary',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Nivel de experiencia en gimnasio</Label>
            <div className="grid grid-cols-3 gap-2">
              {(catalog?.levels ?? []).map((lvl) => (
                <button
                  key={lvl.code}
                  type="button"
                  onClick={() => setExperienceLevel(lvl.code)}
                  className={cn(
                    'rounded-2xl border py-2.5 text-xs font-semibold transition-all sm:text-sm',
                    experienceLevel === lvl.code
                      ? 'border-champagne bg-champagne-soft text-champagne dark:bg-champagne/20'
                      : 'border-border bg-secondary/40 text-foreground hover:bg-secondary',
                  )}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Unidad de carga preferida</Label>
            <div className="grid grid-cols-2 gap-2">
              {(['KG', 'LB'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setPreferredUnit(unit)}
                  className={cn(
                    'rounded-2xl border py-2.5 text-sm font-bold transition-all',
                    preferredUnit === unit
                      ? 'border-champagne bg-champagne-soft text-champagne dark:bg-champagne/20'
                      : 'border-border bg-secondary/40 text-foreground hover:bg-secondary',
                  )}
                >
                  {unit === 'KG' ? 'Kilogramos (kg)' : 'Libras (lb)'}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Acciones principales */}
      <div className="space-y-2.5 pt-1">
        <Button
          size="lg"
          className="w-full"
          disabled={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
        >
          {saveMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Guardando preferencias...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Guardar Preferencias
            </>
          )}
        </Button>

        <Button
          size="lg"
          variant="secondary"
          className="w-full"
          onClick={() => navigate('/rutinas?generar=1')}
        >
          <Sparkles className="h-4 w-4 text-champagne" />
          Sugerir rutinas con este perfil
        </Button>

        <Button
          size="lg"
          variant="destructive"
          className="w-full"
          onClick={() => void handleLogout()}
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </Button>
      </div>
    </div>
  );
}
