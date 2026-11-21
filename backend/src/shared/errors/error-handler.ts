import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { env } from '../../config/env.js';
import { AppError } from './app-error.js';

export function globalErrorHandler(
  error: FastifyError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
): void {
  if (error instanceof AppError) {
    reply.status(error.statusCode).send({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    reply.status(400).send({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Los datos enviados no son válidos.',
        details: error.issues.map((issue) => ({
          campo: issue.path.join('.') || 'body',
          mensaje: issue.message,
        })),
      },
    });
    return;
  }

  // Errores de validación de fastify-type-provider-zod
  const fastifyErr = error as FastifyError & {
    validation?: Array<{ instancePath?: string; message?: string }>;
  };

  if (fastifyErr.code === 'FST_ERR_VALIDATION' || fastifyErr.validation) {
    reply.status(400).send({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Los datos enviados contienen campos inválidos o no permitidos.',
        details: (fastifyErr.validation ?? []).map((item) => ({
          campo: item.instancePath?.replace(/^\//, '') || 'request',
          mensaje: item.message ?? 'Valor inválido',
        })),
      },
    });
    return;
  }

  if (fastifyErr.statusCode === 429) {
    reply.status(429).send({
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Has superado el límite de solicitudes. Espera un momento antes de reintentar.',
      },
    });
    return;
  }

  request.log.error({ err: error }, 'Error interno no controlado');

  reply.status(500).send({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message:
        env.NODE_ENV === 'production'
          ? 'Ocurrió un error interno en el servidor.'
          : error.message || 'Ocurrió un error interno en el servidor.',
    },
  });
}
