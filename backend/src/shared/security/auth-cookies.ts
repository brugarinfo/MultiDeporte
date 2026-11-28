import type { FastifyReply } from 'fastify';
import { env } from '../../config/env.js';
import { parseDurationToMs } from './jwt.js';

export const ACCESS_COOKIE_NAME = 'md_access_token';
export const REFRESH_COOKIE_NAME = 'md_refresh_token';

const isSecureCookie = env.NODE_ENV === 'production' || env.COOKIE_SECURE;

export function setAuthCookies(
  reply: FastifyReply,
  tokens: { accessToken: string; refreshToken: string },
): void {
  const accessMs = parseDurationToMs(env.JWT_ACCESS_TTL);
  const refreshMs = parseDurationToMs(env.JWT_REFRESH_TTL);
  const accessMaxAgeSeconds = Math.floor(accessMs / 1000);
  const refreshMaxAgeSeconds = Math.floor(refreshMs / 1000);
  const now = Date.now();

  // SameSite=Lax + Max-Age + Expires explícito:
  // Garantiza persistencia en PWA instalada (iOS/Android) y compatibilidad con redirects OAuth (Google/Apple),
  // manteniendo protección CSRF en peticiones cross-site mutantes.
  reply.setCookie(ACCESS_COOKIE_NAME, tokens.accessToken, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax',
    path: '/api/v1',
    maxAge: accessMaxAgeSeconds,
    expires: new Date(now + accessMs),
  });

  reply.setCookie(REFRESH_COOKIE_NAME, tokens.refreshToken, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: refreshMaxAgeSeconds,
    expires: new Date(now + refreshMs),
  });
}

export function clearAuthCookies(reply: FastifyReply): void {
  reply.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax',
    path: '/api/v1',
  });

  reply.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax',
    path: '/api/v1/auth',
  });
}
