import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, Loader2, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const { user, updateLocalProfile } = useAuth();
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

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">
            Perfil Deportivo
          </h1>
          <p className="text-sm text-muted-foreground">
            Usamos estos datos para sugerir tu división semanal y ejercicios ideales.
          </p>
        </div>
        <Badge tone="primary">
          <Trophy className="h-3.5 w-3.5" />
          {selectedSportInfo?.label ?? primarySport}
        </Badge>
      </div>

      {feedback && (
        <div
          className={cn(
            'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm',
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-red-200 bg-red-50 text-red-700',
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Selección de deporte principal */}
      <Card>
        <CardHeader>
          <CardTitle>Deporte principal</CardTitle>
          <CardDescription>
            Elige la disciplina a la que quieres orientar tu entrenamiento en gimnasio.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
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
                        setFeedback(null);
                      }}
                      className={cn(
                        'rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-all',
                        active
                          ? 'border-primary bg-primary/15 text-primary shadow-sm'
                          : 'border-border bg-background/50 text-foreground hover:bg-secondary/60',
                      )}
                    >
                      {sport.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {selectedSportInfo && (
            <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs text-muted-foreground">
              <span className="font-semibold text-primary">
                Enfoque para {selectedSportInfo.label}:{' '}
              </span>
              {selectedSportInfo.description}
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
            <Label>Días por semana ({daysPerWeek} {daysPerWeek === 1 ? 'día' : 'días'})</Label>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setDaysPerWeek(day)}
                  className={cn(
                    'flex h-11 items-center justify-center rounded-xl border text-sm font-bold transition-all',
                    daysPerWeek === day
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background/50 text-foreground hover:bg-secondary',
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
                    'rounded-xl border py-2.5 text-sm font-bold transition-all',
                    sessionDurationMin === mins
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-background/50 text-foreground hover:bg-secondary',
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
                    'rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all sm:text-sm',
                    goal === item.code
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-background/50 text-foreground hover:bg-secondary',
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
                    'rounded-xl border py-2.5 text-xs font-semibold transition-all sm:text-sm',
                    experienceLevel === lvl.code
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-background/50 text-foreground hover:bg-secondary',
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
                    'rounded-xl border py-2.5 text-sm font-bold transition-all',
                    preferredUnit === unit
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-background/50 text-foreground hover:bg-secondary',
                  )}
                >
                  {unit === 'KG' ? 'Kilogramos (kg)' : 'Libras (lb)'}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          size="lg"
          className="flex-1"
          disabled={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
        >
          {saveMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Guardando...
            </>
          ) : (
            'Guardar configuración'
          )}
        </Button>

        <Button
          size="lg"
          variant="secondary"
          className="flex-1"
          onClick={() => navigate('/rutinas?generar=1')}
        >
          <Sparkles className="h-4 w-4 text-primary" />
          Sugerir rutinas ahora
        </Button>
      </div>
    </div>
  );
}
