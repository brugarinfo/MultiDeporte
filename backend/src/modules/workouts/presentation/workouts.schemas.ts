import { z } from 'zod';
import { weightUnitSchema } from '../../profile/presentation/profile.schemas.js';

export const setTypeSchema = z.enum(['WARMUP', 'WORKING', 'DROPSET', 'FAILURE']);

export const sessionIdParamsSchema = z
  .object({
    id: z.string().uuid('El identificador de sesión debe ser un UUID válido.'),
  })
  .strict();

export const sessionSetParamsSchema = z
  .object({
    id: z.string().uuid('El identificador de sesión debe ser un UUID válido.'),
    setId: z.string().uuid('El identificador de serie debe ser un UUID válido.'),
  })
  .strict();

export const exerciseLastParamsSchema = z
  .object({
    exerciseId: z
      .string()
      .uuid('El identificador del ejercicio debe ser un UUID válido.'),
  })
  .strict();

export const startWorkoutBodySchema = z
  .object({
    routineId: z.string().uuid().nullable().optional(),
    title: z.string().trim().min(2).max(160).optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()
  .optional();

export const logSetBodySchema = z
  .object({
    exerciseId: z.string().uuid('Selecciona un ejercicio válido.'),
    setNumber: z.number().int().min(1).max(50).optional(),
    setType: setTypeSchema.optional().default('WORKING'),
    weight: z
      .number()
      .min(0, 'El peso no puede ser negativo.')
      .max(1500, 'El peso ingresado supera el límite permitido.'),
    unit: weightUnitSchema.optional().default('KG'),
    reps: z
      .number()
      .int('Las repeticiones deben ser un número entero.')
      .min(1, 'Debes registrar al menos 1 repetición.')
      .max(500),
    notes: z.string().trim().max(400).nullable().optional(),
  })
  .strict();

export const updateSetBodySchema = z
  .object({
    setType: setTypeSchema.optional(),
    weight: z.number().min(0).max(1500),
    unit: weightUnitSchema,
    reps: z.number().int().min(1).max(500),
    notes: z.string().trim().max(400).nullable().optional(),
  })
  .strict();

export const finishWorkoutBodySchema = z
  .object({
    status: z.enum(['COMPLETED', 'CANCELLED']).optional().default('COMPLETED'),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .strict()
  .optional();

export const workoutHistoryQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(500).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(15),
    month: z
      .string()
      .regex(/^\d{4}-\d{2}$/, 'El mes debe tener el formato AAAA-MM.')
      .optional(),
  })
  .strict();
