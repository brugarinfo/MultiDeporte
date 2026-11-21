import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  getAuthenticatedUserId,
  requireAuth,
} from '../../../shared/security/auth-guard.js';
import type { GetProfileUseCase } from '../application/get-profile.use-case.js';
import type { UpsertProfileUseCase } from '../application/upsert-profile.use-case.js';
import { upsertProfileBodySchema } from './profile.schemas.js';

export interface ProfileRoutesDeps {
  getProfileUseCase: GetProfileUseCase;
  upsertProfileUseCase: UpsertProfileUseCase;
}

export function registerProfileRoutes(
  fastify: FastifyInstance,
  deps: ProfileRoutesDeps,
): void {
  const app = fastify.withTypeProvider<ZodTypeProvider>();

  app.get(
    '/',
    {
      preHandler: [requireAuth],
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const profile = await deps.getProfileUseCase.execute(userId);
      return { data: profile };
    },
  );

  app.put(
    '/',
    {
      preHandler: [requireAuth],
      schema: {
        body: upsertProfileBodySchema,
      },
    },
    async (request) => {
      const userId = getAuthenticatedUserId(request);
      const profile = await deps.upsertProfileUseCase.execute(
        userId,
        request.body,
      );
      return {
        message: 'Perfil deportivo actualizado correctamente.',
        data: profile,
      };
    },
  );
}
