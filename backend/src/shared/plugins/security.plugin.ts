import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { env } from '../../config/env.js';

async function securityPluginImpl(fastify: FastifyInstance): Promise<void> {
  const allowedOrigins = new Set(
    env.CORS_ORIGIN.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  );

  if (env.APP_PUBLIC_URL) {
    allowedOrigins.add(env.APP_PUBLIC_URL.replace(/\/+$/, ''));
  }

  if (process.env['VERCEL_URL']) {
    allowedOrigins.add(`https://${process.env['VERCEL_URL']}`);
  }

  await fastify.register(helmet, {
    global: true,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        scriptSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  });

  await fastify.register(cors, {
    origin: (origin, callback) => {
      // Permitir peticiones sin cabecera Origin (same-origin, healthchecks)
      if (!origin) {
        callback(null, true);
        return;
      }
      if (allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origen no permitido por política CORS'), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'X-Requested-With'],
  });

  await fastify.register(cookie);

  await fastify.register(rateLimit, {
    global: true,
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW_MS,
    errorResponseBuilder: () => ({
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Demasiadas solicitudes. Por favor, espera un momento antes de reintentar.',
      },
    }),
  });
}

export const securityPlugin = fp(securityPluginImpl, {
  name: 'security-plugin',
});
