import { z } from 'zod';

export const sportTypeSchema = z.enum([
  'CYCLING',
  'RUNNING',
  'SWIMMING',
  'TRIATHLON',
  'ROWING',
  'FOOTBALL',
  'HOCKEY',
  'RUGBY',
  'BASKETBALL',
  'HANDBALL',
  'VOLLEYBALL',
  'TENNIS',
  'PADEL',
  'HYROX',
  'CROSS_TRAINING',
  'MARTIAL_ARTS',
  'BODYBUILDING',
  'POWERLIFTING',
]);

export const trainingGoalSchema = z.enum([
  'STRENGTH',
  'HYPERTROPHY',
  'ENDURANCE',
  'POWER',
  'INJURY_PREVENTION',
  'GENERAL_FITNESS',
]);

export const experienceLevelSchema = z.enum([
  'BEGINNER',
  'INTERMEDIATE',
  'ADVANCED',
]);

export const weightUnitSchema = z.enum(['KG', 'LB']);

export const upsertProfileBodySchema = z
  .object({
    primarySport: sportTypeSchema,
    daysPerWeek: z
      .number()
      .int('Los días por semana deben ser un número entero.')
      .min(1, 'Debes entrenar al menos 1 día por semana.')
      .max(7, 'El máximo es de 7 días por semana.'),
    sessionDurationMin: z
      .number()
      .int('La duración debe expresarse en minutos enteros.')
      .min(20, 'La duración mínima de sesión es de 20 minutos.')
      .max(180, 'La duración máxima de sesión es de 180 minutos.'),
    goal: trainingGoalSchema,
    experienceLevel: experienceLevelSchema,
    preferredUnit: weightUnitSchema,
  })
  .strict();
