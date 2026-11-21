import type { ExperienceLevel, TrainingGoal } from '@prisma/client';
import { SPORT_LABELS } from '../../../../config/sports-catalog.js';
import type { ExerciseEntity } from '../../../exercises/domain/exercise.entity.js';
import type {
  DayTemplate,
  ExerciseSlotRule,
  GeneratedRoutineDay,
  GeneratedRoutineExercise,
  GeneratedSplitPlan,
  RoutineGenerationInput,
} from './routine-strategy.interface.js';

export interface SessionBudget {
  exerciseCount: number;
  levelSetDelta: number;
}

/**
 * Calcula cuántos ejercicios caben de forma realista en la duración configurada,
 * descontando ~15% de entrada en calor y considerando el tiempo de descanso del objetivo.
 */
export function computeSessionBudget(
  sessionDurationMin: number,
  goal: TrainingGoal,
  experienceLevel: ExperienceLevel,
): SessionBudget {
  const effectiveMinutes = Math.max(18, Math.round(sessionDurationMin * 0.85));

  const minutesPerExerciseByGoal: Record<TrainingGoal, number> = {
    STRENGTH: 10,
    POWER: 9.5,
    HYPERTROPHY: 8,
    GENERAL_FITNESS: 7.5,
    ENDURANCE: 6.5,
    INJURY_PREVENTION: 6.5,
  };

  const minutesPerExercise = minutesPerExerciseByGoal[goal];
  const rawCount = Math.round(effectiveMinutes / minutesPerExercise);

  let minExercises = 3;
  let maxExercises = 9;
  if (sessionDurationMin <= 35) {
    minExercises = 3;
    maxExercises = 4;
  } else if (sessionDurationMin <= 50) {
    minExercises = 4;
    maxExercises = 6;
  } else if (sessionDurationMin <= 70) {
    minExercises = 5;
    maxExercises = 7;
  } else {
    minExercises = 6;
    maxExercises = 9;
  }

  const exerciseCount = Math.max(minExercises, Math.min(maxExercises, rawCount));

  const levelSetDelta =
    experienceLevel === 'BEGINNER' ? -1 : experienceLevel === 'ADVANCED' ? 1 : 0;

  return { exerciseCount, levelSetDelta };
}

export function computePrescription(
  goal: TrainingGoal,
  experienceLevel: ExperienceLevel,
  isCompound: boolean,
  focusOverride?: ExerciseSlotRule['focusOverride'],
): {
  targetSets: number;
  minReps: number;
  maxReps: number;
  restSeconds: number;
} {
  const delta =
    experienceLevel === 'BEGINNER' ? -1 : experienceLevel === 'ADVANCED' ? 1 : 0;

  if (focusOverride === 'POWER') {
    return {
      targetSets: Math.max(2, Math.min(5, 3 + Math.max(0, delta))),
      minReps: 3,
      maxReps: 5,
      restSeconds: 120,
    };
  }

  if (focusOverride === 'PREVENTION') {
    return {
      targetSets: Math.max(2, Math.min(4, 3 + Math.min(0, delta))),
      minReps: 12,
      maxReps: 15,
      restSeconds: 45,
    };
  }

  if (focusOverride === 'CORE') {
    return {
      targetSets: Math.max(2, Math.min(4, 3 + Math.min(0, delta))),
      minReps: 10,
      maxReps: 15,
      restSeconds: 45,
    };
  }

  if (focusOverride === 'CONDITIONING') {
    return {
      targetSets: Math.max(2, Math.min(5, 3 + Math.max(0, delta))),
      minReps: 12,
      maxReps: 20,
      restSeconds: 60,
    };
  }

  switch (goal) {
    case 'STRENGTH':
      return isCompound
        ? {
            targetSets: Math.max(3, Math.min(5, 4 + delta)),
            minReps: 4,
            maxReps: 6,
            restSeconds: 150,
          }
        : {
            targetSets: Math.max(2, Math.min(4, 3 + delta)),
            minReps: 6,
            maxReps: 10,
            restSeconds: 90,
          };

    case 'POWER':
      return isCompound
        ? {
            targetSets: Math.max(3, Math.min(5, 4 + delta)),
            minReps: 3,
            maxReps: 6,
            restSeconds: 150,
          }
        : {
            targetSets: Math.max(2, Math.min(4, 3 + delta)),
            minReps: 8,
            maxReps: 12,
            restSeconds: 75,
          };

    case 'HYPERTROPHY':
      return isCompound
        ? {
            targetSets: Math.max(3, Math.min(5, 4 + delta)),
            minReps: 8,
            maxReps: 10,
            restSeconds: 90,
          }
        : {
            targetSets: Math.max(2, Math.min(4, 3 + delta)),
            minReps: 10,
            maxReps: 15,
            restSeconds: 60,
          };

    case 'ENDURANCE':
      return {
        targetSets: Math.max(2, Math.min(4, 3 + Math.min(0, delta))),
        minReps: 12,
        maxReps: 16,
        restSeconds: 50,
      };

    case 'INJURY_PREVENTION':
      return {
        targetSets: Math.max(2, Math.min(4, 3 + Math.min(0, delta))),
        minReps: 10,
        maxReps: 15,
        restSeconds: 60,
      };

    case 'GENERAL_FITNESS':
    default:
      return isCompound
        ? {
            targetSets: Math.max(2, Math.min(4, 3 + Math.max(0, delta))),
            minReps: 8,
            maxReps: 12,
            restSeconds: 90,
          }
        : {
            targetSets: Math.max(2, Math.min(4, 3 + Math.min(0, delta))),
            minReps: 10,
            maxReps: 14,
            restSeconds: 60,
          };
  }
}

function scoreExerciseForSlot(
  exercise: ExerciseEntity,
  slot: ExerciseSlotRule,
  weeklyUsedCount: Map<string, number>,
): number {
  let score = 0;

  const lowerName = `${exercise.name} ${exercise.nameEs}`.toLowerCase();

  if (slot.keywords && slot.keywords.length > 0) {
    const matchedKeyword = slot.keywords.some((kw) =>
      lowerName.includes(kw.toLowerCase()),
    );
    if (matchedKeyword) score += 60;
  }

  if (slot.targetMuscles && slot.targetMuscles.length > 0) {
    if (slot.targetMuscles.includes(exercise.targetMuscle.toLowerCase())) {
      score += 40;
    } else if (
      exercise.secondaryMuscles.some((m) =>
        slot.targetMuscles!.includes(m.toLowerCase()),
      )
    ) {
      score += 15;
    }
  }

  if (slot.bodyParts && slot.bodyParts.length > 0) {
    if (slot.bodyParts.includes(exercise.bodyPart.toLowerCase())) {
      score += 20;
    }
  }

  if (slot.preferCompound !== undefined) {
    if (exercise.isCompound === slot.preferCompound) {
      score += 12;
    }
  }

  // Penaliza reutilizar el mismo ejercicio en varios días para dar variedad semanal
  const timesUsed = weeklyUsedCount.get(exercise.id) ?? 0;
  score -= timesUsed * 25;

  return score;
}

export function buildSplitFromTemplates(
  input: RoutineGenerationInput,
  catalog: ExerciseEntity[],
  config: {
    splitName: string;
    rationale: string;
    dayTemplates: DayTemplate[];
  },
): GeneratedSplitPlan {
  const budget = computeSessionBudget(
    input.sessionDurationMin,
    input.goal,
    input.experienceLevel,
  );

  const weeklyUsedCount = new Map<string, number>();
  const sportLabel = SPORT_LABELS[input.sport];

  const routines: GeneratedRoutineDay[] = config.dayTemplates.map(
    (template, dayIdx) => {
      const dayNumber = dayIdx + 1;
      const selectedIdsInDay = new Set<string>();
      const selectedSlots = template.slots.slice(0, budget.exerciseCount);

      // Si el presupuesto permite más ejercicios que los slots definidos, cicla sobre ellos
      while (
        selectedSlots.length < budget.exerciseCount &&
        template.slots.length > 0
      ) {
        const nextSlot = template.slots[selectedSlots.length % template.slots.length];
        if (nextSlot) selectedSlots.push(nextSlot);
      }

      const rawPicked: Array<{
        exercise: ExerciseEntity;
        slot: ExerciseSlotRule;
      }> = [];

      for (const slot of selectedSlots) {
        const candidates = catalog.filter((ex) => !selectedIdsInDay.has(ex.id));
        if (candidates.length === 0) break;

        let bestExercise = candidates[0]!;
        let bestScore = -Infinity;

        for (const candidate of candidates) {
          const score = scoreExerciseForSlot(candidate, slot, weeklyUsedCount);
          if (score > bestScore) {
            bestScore = score;
            bestExercise = candidate;
          }
        }

        selectedIdsInDay.add(bestExercise.id);
        weeklyUsedCount.set(
          bestExercise.id,
          (weeklyUsedCount.get(bestExercise.id) ?? 0) + 1,
        );
        rawPicked.push({ exercise: bestExercise, slot });
      }

      // Orden fisiológico: potencia / compuestos primero, accesorios y core después
      rawPicked.sort((a, b) => {
        const priority = (item: { exercise: ExerciseEntity; slot: ExerciseSlotRule }): number => {
          if (item.slot.focusOverride === 'POWER') return 0;
          if (item.exercise.isCompound && item.slot.focusOverride !== 'CORE') return 1;
          if (item.slot.focusOverride === 'PREVENTION') return 2;
          if (item.slot.focusOverride === 'CORE') return 3;
          return 2;
        };
        return priority(a) - priority(b);
      });

      const exercises: GeneratedRoutineExercise[] = rawPicked.map(
        ({ exercise, slot }, index) => {
          const prescription = computePrescription(
            input.goal,
            input.experienceLevel,
            exercise.isCompound,
            slot.focusOverride,
          );

          return {
            exerciseId: exercise.id,
            orderIndex: index,
            targetSets: prescription.targetSets,
            minReps: prescription.minReps,
            maxReps: prescription.maxReps,
            restSeconds: prescription.restSeconds,
            notes: slot.note ?? null,
            exercise: {
              id: exercise.id,
              name: exercise.name,
              nameEs: exercise.nameEs,
              bodyPartEs: exercise.bodyPartEs,
              targetMuscleEs: exercise.targetMuscleEs,
              equipmentEs: exercise.equipmentEs,
              mediaUrl: exercise.mediaUrl,
              isCompound: exercise.isCompound,
            },
          };
        },
      );

      return {
        dayNumber,
        name: `Día ${dayNumber} · ${template.name}`,
        description: `${template.description} (Adaptado a ${sportLabel}).`,
        estimatedMinutes: input.sessionDurationMin,
        focusTag: template.focusTag,
        exercises,
      };
    },
  );

  return {
    splitName: config.splitName,
    rationale: config.rationale,
    sport: input.sport,
    daysPerWeek: input.daysPerWeek,
    sessionDurationMin: input.sessionDurationMin,
    goal: input.goal,
    experienceLevel: input.experienceLevel,
    routines,
  };
}
