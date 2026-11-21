import type { PrismaClient } from '@prisma/client';
import type {
  AuthUserRecord,
  IAuthRepository,
  PublicUserWithProfile,
  RefreshTokenRecord,
} from '../domain/auth.repository.interface.js';

export class PrismaAuthRepository implements IAuthRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        createdAt: true,
      },
    });
  }

  public async findUserWithProfileById(
    userId: string,
  ): Promise<PublicUserWithProfile | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        sportProfile: {
          select: {
            primarySport: true,
            daysPerWeek: true,
            sessionDurationMin: true,
            goal: true,
            experienceLevel: true,
            preferredUnit: true,
          },
        },
      },
    });

    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
      profile: user.sportProfile,
    };
  }

  public async createUserWithDefaultProfile(input: {
    email: string;
    name: string;
    passwordHash: string;
  }): Promise<PublicUserWithProfile> {
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash: input.passwordHash,
        sportProfile: {
          create: {
            primarySport: 'BODYBUILDING',
            daysPerWeek: 3,
            sessionDurationMin: 60,
            goal: 'GENERAL_FITNESS',
            experienceLevel: 'INTERMEDIATE',
            preferredUnit: 'KG',
          },
        },
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        sportProfile: {
          select: {
            primarySport: true,
            daysPerWeek: true,
            sessionDurationMin: true,
            goal: true,
            experienceLevel: true,
            preferredUnit: true,
          },
        },
      },
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
      profile: user.sportProfile,
    };
  }

  public async createRefreshToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.refreshToken.create({
      data: {
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
    });
  }

  public async findRefreshTokenByHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | null> {
    return this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        tokenHash: true,
        expiresAt: true,
        revokedAt: true,
      },
    });
  }

  public async revokeRefreshToken(tokenHash: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  public async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  public async createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      // Invalidar tokens anteriores no usados del mismo usuario
      await tx.passwordResetToken.updateMany({
        where: { userId: input.userId, usedAt: null },
        data: { usedAt: new Date() },
      });

      await tx.passwordResetToken.create({
        data: {
          userId: input.userId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        },
      });
    });
  }

  public async consumePasswordResetTokenAndUpdatePassword(input: {
    tokenHash: string;
    newPasswordHash: string;
  }): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const record = await tx.passwordResetToken.findUnique({
        where: { tokenHash: input.tokenHash },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
          usedAt: true,
        },
      });

      if (!record || record.usedAt !== null || record.expiresAt <= now) {
        return false;
      }

      // 1. Marcar token como usado (single-use)
      await tx.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      });

      // 2. Actualizar hash de contraseña con Argon2id
      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash: input.newPasswordHash },
      });

      // 3. Revocar todas las sesiones activas por seguridad
      await tx.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: now },
      });

      return true;
    });
  }
}
