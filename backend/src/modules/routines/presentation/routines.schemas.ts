import { z } from 'zod';
import {
  experienceLevelSchema,
  sportTypeSchema,
  trainingGoalSchema,
} from '../../profile/presentation/profile.schemas.js';

export const routineExerciseItemSchema = z
  .object({
    exerciseId: z
      .string()
      .uuid('El identificador de cada ejercicio debe ser un UUID válido.'),
    orderIndex: z.number().int().min(0).max(50).optional().default(0),
    targetSets: z
      .number()
      .int()
      .min(1, 'Cada ejercicio debe tener al menos 1 serie.')
      .max(20, 'El máximo es 20 series por ejercicio.'),
    minReps: z
      .number()
      .int()
      .min(1, 'Las repeticiones mínimas deben ser al menos 1.')
      .max(200),
    maxReps: z
      .number()
      .int()
      .min(1, 'Las repeticiones máximas deben ser al menos 1.')
      .max(200),
    restSeconds: z
      .number()
      .int()
      .min(10, 'El descanso mínimo es de 10 segundos.')
      .max(600, 'El descanso máximo es de 600 segundos.'),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .strict()
  .refine((data) => data.maxReps >= data.minReps, {
    message: 'Las repeticiones máximas deben ser mayores o iguales a las mínimas.',
    path: ['maxReps'],
  });

export const routineIdParamsSchema = z
  .object({
    id: z.string().uuid('El identificador de la rutina debe ser un UUID válido.'),
  })
  .strict();

export const listRoutinesQuerySchema = z
  .object({
    includeArchived: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => v === 'true'),
  })
  .strict();

export const createRoutineBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre de la rutina debe tener al menos 2 caracteres.')
      .max(140),
    description: z.string().trim().max(1000).nullable().optional(),
    dayNumber: z.number().int().min(1).max(7).nullable().optional(),
    sportContext: sportTypeSchema.nullable().optional(),
    estimatedMinutes: z.number().int().min(10).max(240).nullable().optional(),
    exercises: z
      .array(routineExerciseItemSchema)
      .min(1, 'La rutina debe incluir al menos un ejercicio.')
      .max(30, 'La rutina no puede superar los 30 ejercicios.'),
  })
  .strict();

export const updateRoutineBodySchema = z
  .object({
    name: z.string().trim().min(2).max(140).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    dayNumber: z.number().int().min(1).max(7).nullable().optional(),
    estimatedMinutes: z.number().int().min(10).max(240).nullable().optional(),
    isArchived: z.boolean().optional(),
    exercises: z
      .array(routineExerciseItemSchema)
      .min(1, 'La rutina debe conservar al menos un ejercicio.')
      .max(30)
      .optional(),
  })
  .strict();

export const generateRoutineBodySchema = z
  .object({
    sport: sportTypeSchema.optional(),
    daysPerWeek: z.number().int().min(1).max(7).optional(),
    sessionDurationMin: z.number().int().min(20).max(180).optional(),
    goal: trainingGoalSchema.optional(),
    experienceLevel: experienceLevelSchema.optional(),
    save: z.boolean().optional().default(false),
  })
  .strict()
  .optional();

export const applySuggestedSplitBodySchema = z
  .object({
    splitName: z.string().trim().min(2).max(120),
    sportContext: sportTypeSchema.nullable().optional(),
    routines: z
      .array(
        z
          .object({
            name: z.string().trim().min(2).max(140),
            description: z.string().trim().max(1000).nullable().optional(),
            dayNumber: z.number().int().min(1).max(7),
            estimatedMinutes: z.number().int().min(10).max(240).nullable().optional(),
            exercises: z.array(routineExerciseItemSchema).min(1).max(30),
          })
          .strict(),
      )
      .min(1, 'Debes incluir al menos una rutina en el plan.')
      .max(7, 'El plan semanal admite un máximo de 7 días.'),
  })
  .strict();
