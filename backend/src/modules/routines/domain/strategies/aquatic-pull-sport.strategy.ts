import type { SportType } from '@prisma/client';
import { SPORT_LABELS } from '../../../../config/sports-catalog.js';
import type { ExerciseEntity } from '../../../exercises/domain/exercise.entity.js';
import type {
  DayTemplate,
  GeneratedSplitPlan,
  IRoutineGenerationStrategy,
  RoutineGenerationInput,
} from './routine-strategy.interface.js';
import { buildSplitFromTemplates } from './strategy.helpers.js';

export class AquaticPullSportStrategy implements IRoutineGenerationStrategy {
  public readonly supportedSports: readonly SportType[] = ['SWIMMING', 'ROWING'];

  public generate(
    input: RoutineGenerationInput,
    catalog: ExerciseEntity[],
  ): GeneratedSplitPlan {
    const sportLabel = SPORT_LABELS[input.sport];
    const isSwimming = input.sport === 'SWIMMING';

    const dayPullCore: DayTemplate = {
      name: isSwimming
        ? 'Tracción de Brazada, Hombros y Core Hidrodinámico'
        : 'Tracción de Espalda, Cadena Posterior y Core',
      description: isSwimming
        ? 'Potencia los dorsales y blinda el manguito rotador mientras refuerza el core anti-extensión.'
        : 'Fortalece la secuencia de empuje-tracción del remo con foco en espalda y estabilidad lumbar.',
      focusTag: 'Tracción y salud escapular',
      slots: [
        {
          keywords: ['pull-up', 'dominadas', 'pulldown'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: isSwimming
            ? ['straight arm', 'pullover']
            : ['seated row', 'bent over row'],
          bodyParts: ['back'],
          preferCompound: !isSwimming,
          note: isSwimming
            ? 'Simula directamente la fase de agarre y empuje bajo el agua.'
            : 'Fortalece la fase final de la palada.',
        },
        {
          keywords: ['face pull'],
          bodyParts: ['shoulders'],
          focusOverride: 'PREVENTION',
          note: 'Previene el hombro de nadador y mejora la estabilidad escapular.',
        },
        {
          keywords: ['external', 'rotación externa'],
          bodyParts: ['shoulders'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['plank', 'dead bug', 'hanging'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
          note: 'Core anti-extensión para mantener línea corporal en el agua/bote.',
        },
        {
          keywords: ['push-up', 'incline'],
          bodyParts: ['chest'],
          preferCompound: true,
        },
        {
          keywords: ['one arm', 'remo unilateral'],
          bodyParts: ['back'],
          preferCompound: true,
        },
      ],
    };

    const dayLegsPower: DayTemplate = {
      name: isSwimming
        ? 'Potencia de Salida/Viraje, Patada y Estabilidad'
        : 'Empuje de Piernas y Cadena Posterior',
      description: isSwimming
        ? 'Fuerza explosiva para salidas y virajes combinada con estabilidad de cadera y core.'
        : 'Maximiza la potencia inicial de piernas en cada remada protegiendo la zona lumbar.',
      focusTag: 'Piernas y potencia',
      slots: [
        {
          keywords: ['squat', 'sentadilla', 'leg press'],
          targetMuscles: ['quads'],
          preferCompound: true,
        },
        {
          keywords: ['deadlift', 'romanian', 'peso muerto'],
          targetMuscles: ['hamstrings', 'glutes'],
          preferCompound: true,
        },
        {
          keywords: ['box jump', 'swing'],
          bodyParts: ['upper legs'],
          focusOverride: 'POWER',
        },
        {
          keywords: ['hip thrust', 'lunge'],
          targetMuscles: ['glutes'],
          preferCompound: true,
        },
        {
          keywords: ['seated row', 'pulldown'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['pallof', 'dead bug'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
        {
          keywords: ['calf', 'leg curl'],
          bodyParts: ['lower legs', 'upper legs'],
          focusOverride: 'PREVENTION',
        },
      ],
    };

    const sequence =
      input.daysPerWeek === 1
        ? [dayPullCore]
        : [
            dayPullCore,
            dayLegsPower,
            dayPullCore,
            dayLegsPower,
            dayPullCore,
            dayLegsPower,
            dayPullCore,
          ].slice(0, input.daysPerWeek);

    return buildSplitFromTemplates(input, catalog, {
      splitName: `Fuerza Específica para ${sportLabel} (${input.daysPerWeek}d)`,
      rationale: `Plan diseñado para ${sportLabel}: prioriza tracción dorsal, estabilidad del manguito rotador, core anti-extensión y potencia de piernas para salidas, virajes o impulso de palada.`,
      dayTemplates: sequence,
    });
  }
}
