import { z } from 'zod';

export const searchExercisesQuerySchema = z
  .object({
    search: z.string().trim().max(120).optional(),
    bodyPart: z.string().trim().max(80).optional(),
    targetMuscle: z.string().trim().max(80).optional(),
    equipment: z.string().trim().max(80).optional(),
    page: z.coerce.number().int().min(1).max(500).default(1),
    limit: z.coerce.number().int().min(1).max(60).default(20),
  })
  .strict();

export const exerciseIdParamsSchema = z
  .object({
    id: z.string().uuid('El identificador del ejercicio debe ser un UUID válido.'),
  })
  .strict();

export const exerciseMediaQuerySchema = z
  .object({
    variant: z.enum(['gif', 'thumb']).optional().default('gif'),
  })
  .strict();

export const syncExercisesBodySchema = z
  .object({
    limit: z.number().int().min(10).max(1500).optional(),
    offset: z.number().int().min(0).max(5000).optional(),
  })
  .strict()
  .optional();
