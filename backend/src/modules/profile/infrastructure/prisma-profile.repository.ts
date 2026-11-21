import type { PrismaClient } from '@prisma/client';
import type {
  IProfileRepository,
  SportProfileEntity,
  UpsertProfileInput,
} from '../domain/profile.repository.interface.js';

export class PrismaProfileRepository implements IProfileRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async findByUserId(userId: string): Promise<SportProfileEntity | null> {
    return this.prisma.sportProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        userId: true,
        primarySport: true,
        daysPerWeek: true,
        sessionDurationMin: true,
        goal: true,
        experienceLevel: true,
        preferredUnit: true,
        updatedAt: true,
      },
    });
  }

  public async upsertByUserId(
    userId: string,
    input: UpsertProfileInput,
  ): Promise<SportProfileEntity> {
    return this.prisma.sportProfile.upsert({
      where: { userId },
      create: {
        userId,
        primarySport: input.primarySport,
        daysPerWeek: input.daysPerWeek,
        sessionDurationMin: input.sessionDurationMin,
        goal: input.goal,
        experienceLevel: input.experienceLevel,
        preferredUnit: input.preferredUnit,
      },
      update: {
        primarySport: input.primarySport,
        daysPerWeek: input.daysPerWeek,
        sessionDurationMin: input.sessionDurationMin,
        goal: input.goal,
        experienceLevel: input.experienceLevel,
        preferredUnit: input.preferredUnit,
      },
      select: {
        id: true,
        userId: true,
        primarySport: true,
        daysPerWeek: true,
        sessionDurationMin: true,
        goal: true,
        experienceLevel: true,
        preferredUnit: true,
        updatedAt: true,
      },
    });
  }
}
