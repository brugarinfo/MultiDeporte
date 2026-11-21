import type {
  ExperienceLevel,
  SportType,
  TrainingGoal,
  WeightUnit,
} from '@prisma/client';

export interface SportProfileEntity {
  id: string;
  userId: string;
  primarySport: SportType;
  daysPerWeek: number;
  sessionDurationMin: number;
  goal: TrainingGoal;
  experienceLevel: ExperienceLevel;
  preferredUnit: WeightUnit;
  updatedAt: Date;
}

export interface UpsertProfileInput {
  primarySport: SportType;
  daysPerWeek: number;
  sessionDurationMin: number;
  goal: TrainingGoal;
  experienceLevel: ExperienceLevel;
  preferredUnit: WeightUnit;
}

export interface IProfileRepository {
  findByUserId(userId: string): Promise<SportProfileEntity | null>;
  upsertByUserId(
    userId: string,
    input: UpsertProfileInput,
  ): Promise<SportProfileEntity>;
}
