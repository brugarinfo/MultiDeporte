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

export class CourtJumpSportStrategy implements IRoutineGenerationStrategy {
  public readonly supportedSports: readonly SportType[] = [
    'VOLLEYBALL',
    'BASKETBALL',
    'TENNIS',
    'PADEL',
  ];

  public generate(
    input: RoutineGenerationInput,
    catalog: ExerciseEntity[],
  ): GeneratedSplitPlan {
    const sportLabel = SPORT_LABELS[input.sport];
    const isRacquet = input.sport === 'TENNIS' || input.sport === 'PADEL';
    const isVolley = input.sport === 'VOLLEYBALL';

    const dayJumpLower: DayTemplate = {
      name: isRacquet
        ? 'Agilidad de Piernas, Cadera y Core Rotacional'
        : 'Potencia de Salto Vertical y Control de Rodilla',
      description: isRacquet
        ? 'Fuerza unilateral para arranques cortos, frenadas laterales y estabilidad lumbopélvica.'
        : 'Potencia reactiva para el salto vertical y fortalecimiento tendinoso para absorber aterrizajes.',
      focusTag: isRacquet ? 'Piernas y rotación' : 'Salto y prevención',
      slots: [
        {
          keywords: isRacquet ? ['swing', 'lunge'] : ['box jump', 'saltos'],
          bodyParts: ['upper legs'],
          focusOverride: 'POWER',
          note: isRacquet
            ? 'Extensión explosiva de cadera para salidas rápidas.'
            : 'Aterriza suave absorbiendo el impacto con cadera y rodillas alineadas.',
        },
        {
          keywords: ['squat', 'sentadilla', 'goblet'],
          targetMuscles: ['quads'],
          preferCompound: true,
        },
        {
          keywords: ['bulgarian', 'búlgara', 'lunge'],
          targetMuscles: ['quads', 'glutes'],
          preferCompound: true,
        },
        {
          keywords: ['romanian', 'rumano', 'leg curl'],
          targetMuscles: ['hamstrings'],
          preferCompound: true,
        },
        {
          keywords: ['calf', 'talones'],
          targetMuscles: ['calves'],
          focusOverride: 'PREVENTION',
          note: 'Protección de tobillos y propulsión en saltos/desplazamientos.',
        },
        {
          keywords: ['wood chop', 'pallof'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
        {
          keywords: ['adduction', 'aducción'],
          targetMuscles: ['adductors'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['leg extension', 'extensión'],
          targetMuscles: ['quads'],
          focusOverride: 'PREVENTION',
          note: 'Excelente para fortalecer el tendón rotuliano en saltos repetidos.',
        },
      ],
    };

    const dayShoulderUpper: DayTemplate = {
      name: isVolley
        ? 'Hombro Saludable, Remate y Core'
        : isRacquet
          ? 'Salud de Hombro, Tracción y Potencia Rotacional'
          : 'Tren Superior Atlético y Estabilidad Escapular',
      description:
        'Prioriza estabilidad del manguito rotador, tracción escapular y transferencia del core al brazo.',
      focusTag: 'Hombro y tren superior',
      slots: [
        {
          keywords: ['one arm', 'seated row', 'remo'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['incline', 'push-up', 'bench'],
          bodyParts: ['chest'],
          preferCompound: true,
        },
        {
          keywords: ['face pull'],
          bodyParts: ['shoulders'],
          focusOverride: 'PREVENTION',
          note: 'Imprescindible para prevenir sobrecarga del hombro por golpes sobre la cabeza.',
        },
        {
          keywords: ['external', 'rotación externa'],
          bodyParts: ['shoulders'],
          focusOverride: 'PREVENTION',
          note: 'Fortalecimiento directo del manguito rotador.',
        },
        {
          keywords: ['wood chop', 'leñador'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
          note: 'Potencia rotacional desde cadera hasta tren superior.',
        },
        {
          keywords: ['pulldown', 'pull-up'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['shoulder press', 'lateral raise'],
          bodyParts: ['shoulders'],
          preferCompound: true,
        },
        {
          keywords: ['pallof', 'plank'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
      ],
    };

    const dayFullAthletic: DayTemplate = {
      name: 'Fuerza Explosiva Global y Prevención',
      description:
        'Integra tren inferior reactivo, estabilidad escapular y core anti-rotación en una sesión equilibrada.',
      focusTag: 'Atlético integral',
      slots: [
        {
          keywords: ['swing', 'box jump', 'wall ball'],
          bodyParts: ['upper legs', 'cardio'],
          focusOverride: 'POWER',
        },
        {
          keywords: ['hip thrust', 'goblet'],
          targetMuscles: ['glutes', 'quads'],
          preferCompound: true,
        },
        {
          keywords: ['pull-up', 'pulldown', 'one arm'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['push-up', 'incline'],
          bodyParts: ['chest'],
          preferCompound: true,
        },
        {
          keywords: ['face pull', 'external'],
          bodyParts: ['shoulders'],
          focusOverride: 'PREVENTION',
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
        ? [dayFullAthletic]
        : input.daysPerWeek === 2
          ? [dayJumpLower, dayShoulderUpper]
          : [
              dayJumpLower,
              dayShoulderUpper,
              dayFullAthletic,
              dayShoulderUpper,
              dayJumpLower,
              dayFullAthletic,
              dayShoulderUpper,
            ].slice(0, input.daysPerWeek);

    return buildSplitFromTemplates(input, catalog, {
      splitName: `Fuerza y Prevención para ${sportLabel} (${input.daysPerWeek}d)`,
      rationale: `Plan enfocado en ${sportLabel}: desarrolla potencia de piernas/salto, protege rodillas y tobillos, y blinda el manguito rotador y el core rotacional para gestos explosivos sobre la cabeza o con raqueta.`,
      dayTemplates: sequence,
    });
  }
}
