import type { FastifyInstance } from 'fastify';
import { prisma } from '../../shared/database/prisma.js';
import { GetProfileUseCase } from './application/get-profile.use-case.js';
import { UpsertProfileUseCase } from './application/upsert-profile.use-case.js';
import { PrismaProfileRepository } from './infrastructure/prisma-profile.repository.js';
import { registerProfileRoutes } from './presentation/profile.routes.js';

export async function profileModule(fastify: FastifyInstance): Promise<void> {
  const profileRepository = new PrismaProfileRepository(prisma);

  registerProfileRoutes(fastify, {
    getProfileUseCase: new GetProfileUseCase(profileRepository),
    upsertProfileUseCase: new UpsertProfileUseCase(profileRepository),
  });
}
