import type { IncomingMessage, ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { buildApp } from './app.js';

let appPromise: Promise<FastifyInstance> | null = null;

async function getReadyApp(): Promise<FastifyInstance> {
  if (!appPromise) {
    appPromise = buildApp().then(async (instance) => {
      await instance.ready();
      return instance;
    });
  }
  return appPromise;
}

/**
 * Entrypoint serverless para Vercel Functions (Fluid Compute).
 * Reutiliza la misma instancia modular de Fastify sin alterar server.ts en local.
 */
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const app = await getReadyApp();
  app.server.emit('request', req, res);
}
