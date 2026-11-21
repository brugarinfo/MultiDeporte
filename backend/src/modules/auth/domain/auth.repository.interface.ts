import type { ExperienceLevel, SportType, TrainingGoal, WeightUnit } from '@prisma/client';

export interface AuthUserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
}

export interface PublicUserWithProfile {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
  profile: {
    primarySport: SportType;
    daysPerWeek: number;
    sessionDurationMin: number;
    goal: TrainingGoal;
    experienceLevel: ExperienceLevel;
    preferredUnit: WeightUnit;
  } | null;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}

export interface IAuthRepository {
  findUserByEmail(email: string): Promise<AuthUserRecord | null>;
  findUserWithProfileById(userId: string): Promise<PublicUserWithProfile | null>;
  createUserWithDefaultProfile(input: {
    email: string;
    name: string;
    passwordHash: string;
  }): Promise<PublicUserWithProfile>;
  createRefreshToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  revokeRefreshToken(tokenHash: string): Promise<void>;
  revokeAllUserRefreshTokens(userId: string): Promise<void>;
  createPasswordResetToken(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  consumePasswordResetTokenAndUpdatePassword(input: {
    tokenHash: string;
    newPasswordHash: string;
  }): Promise<boolean>;
}
