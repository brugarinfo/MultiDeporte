import type { FastifyRequest } from 'fastify';
import { AppError } from '../errors/app-error.js';
import { ACCESS_COOKIE_NAME } from './auth-cookies.js';
import { verifyAccessToken } from './jwt.js';

/**
 * Guard de autenticación obligatorio para endpoints privados.
 * Extrae el JWT únicamente desde la cookie HttpOnly e inyecta request.userId.
 */
export async function requireAuth(request: FastifyRequest): Promise<void> {
  const token = request.cookies[ACCESS_COOKIE_NAME];

  if (!token) {
    throw AppError.unauthorized('Sesión no iniciada o expirada.');
  }

  try {
    const payload = await verifyAccessToken(token);
    request.userId = payload.sub;
    request.userEmail = payload.email;
  } catch {
    throw AppError.unauthorized('Token de sesión inválido o expirado.');
  }
}

export function getAuthenticatedUserId(request: FastifyRequest): string {
  if (!request.userId) {
    throw AppError.unauthorized('Sesión no autenticada.');
  }
  return request.userId;
}
