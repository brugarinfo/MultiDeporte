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
  const accessMaxAgeSeconds = Math.floor(parseDurationToMs(env.JWT_ACCESS_TTL) / 1000);
  const refreshMaxAgeSeconds = Math.floor(parseDurationToMs(env.JWT_REFRESH_TTL) / 1000);

  reply.setCookie(ACCESS_COOKIE_NAME, tokens.accessToken, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'strict',
    path: '/api/v1',
    maxAge: accessMaxAgeSeconds,
  });

  reply.setCookie(REFRESH_COOKIE_NAME, tokens.refreshToken, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'strict',
    path: '/api/v1/auth',
    maxAge: refreshMaxAgeSeconds,
  });
}

export function clearAuthCookies(reply: FastifyReply): void {
  reply.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'strict',
    path: '/api/v1',
  });

  reply.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'strict',
    path: '/api/v1/auth',
  });
}
