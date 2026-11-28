import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(128, 'La contraseña no puede superar los 128 caracteres.')
  .regex(/[A-Z]/, 'La contraseña debe incluir al menos una letra mayúscula.')
  .regex(/[a-z]/, 'La contraseña debe incluir al menos una letra minúscula.')
  .regex(/[0-9]/, 'La contraseña debe incluir al menos un número.');

export const registerBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(120, 'El nombre no puede superar los 120 caracteres.'),
    email: z
      .string()
      .trim()
      .email('Ingresa un correo electrónico válido.')
      .max(255),
    password: passwordSchema,
  })
  .strict();

export const loginBodySchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('Ingresa un correo electrónico válido.')
      .max(255),
    password: z.string().min(1, 'Ingresa tu contraseña.').max(128),
  })
  .strict();

export const forgotPasswordBodySchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('Ingresa un correo electrónico válido.')
      .max(255),
  })
  .strict();

export const resetPasswordBodySchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(32, 'Token de recuperación inválido.')
      .max(128, 'Token de recuperación inválido.'),
    newPassword: passwordSchema,
  })
  .strict();

export const oauthExchangeBodySchema = z
  .object({
    accessToken: z
      .string()
      .trim()
      .min(20, 'Token OAuth inválido.')
      .max(4096, 'Token OAuth inválido.'),
  })
  .strict();
