import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_URL: z.string().url('DATABASE_URL debe ser una URL válida de PostgreSQL'),

  CORS_ORIGIN: z.string().min(1).default('http://localhost:5174'),
  APP_PUBLIC_URL: z.string().url().default('http://localhost:5174'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET debe tener al menos 32 caracteres'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET debe tener al menos 32 caracteres'),
  JWT_ACCESS_TTL: z.string().min(2).default('1h'),
  JWT_REFRESH_TTL: z.string().min(2).default('90d'),

  // Supabase Auth (broker opcional para Single Sign-On con Google y Apple)
  SUPABASE_URL: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => v === '' || v.startsWith('https://'), {
      message: 'SUPABASE_URL debe comenzar con https://',
    }),
  SUPABASE_ANON_KEY: z.string().trim().optional().default(''),

  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),

  // Secretos de ExerciseDB: viven estrictamente en backend
  EXERCISEDB_API_KEY: z.string().optional().default(''),
  EXERCISEDB_API_HOST: z.string().min(1).default('exercisedb.p.rapidapi.com'),
  EXERCISEDB_BASE_URL: z
    .string()
    .url()
    .default('https://exercisedb.p.rapidapi.com'),
  EXERCISEDB_SYNC_LIMIT: z.coerce.number().int().min(10).max(1500).default(250),
  EXERCISEDB_SYNC_COOLDOWN_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),

  // URL base opcional de Supabase Storage / CDN para servir los GIFs en producción (Vercel)
  MEDIA_BASE_URL: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((v) => v === '' || v.startsWith('https://'), {
      message: 'MEDIA_BASE_URL debe comenzar con https://',
    }),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Variables de entorno inválidas:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (
  parsed.data.NODE_ENV === 'production' &&
  parsed.data.JWT_ACCESS_SECRET === parsed.data.JWT_REFRESH_SECRET
) {
  console.error(
    '❌ Error de seguridad: JWT_ACCESS_SECRET y JWT_REFRESH_SECRET deben ser distintos en producción.',
  );
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
