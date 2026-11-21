import { z } from 'zod';

export const exerciseProgressParamsSchema = z
  .object({
    exerciseId: z
      .string()
      .uuid('El identificador del ejercicio debe ser un UUID válido.'),
  })
  .strict();

export const exerciseProgressQuerySchema = z
  .object({
    days: z.coerce.number().int().min(7).max(1825).optional(),
  })
  .strict();
