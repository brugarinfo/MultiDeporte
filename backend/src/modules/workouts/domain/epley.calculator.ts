import type { WeightUnit } from '@prisma/client';

const LB_TO_KG = 0.45359237;

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function convertToKg(weight: number, unit: WeightUnit): number {
  if (unit === 'KG') return round2(weight);
  return round2(weight * LB_TO_KG);
}

/**
 * Fórmula de Epley para estimación de 1RM:
 * - Si reps <= 1: 1RM = peso
 * - Si reps > 1:  1RM = peso * (1 + reps / 30)
 */
export function calculateEpley1Rm(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return round2(weightKg);
  return round2(weightKg * (1 + reps / 30));
}

export function calculateSetVolumeKg(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  return round2(weightKg * reps);
}
