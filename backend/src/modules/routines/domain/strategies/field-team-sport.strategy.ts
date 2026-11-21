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

export class FieldTeamSportStrategy implements IRoutineGenerationStrategy {
  public readonly supportedSports: readonly SportType[] = [
    'FOOTBALL',
    'HOCKEY',
    'RUGBY',
    'HANDBALL',
  ];

  public generate(
    input: RoutineGenerationInput,
    catalog: ExerciseEntity[],
  ): GeneratedSplitPlan {
    const sportLabel = SPORT_LABELS[input.sport];
    const isHockey = input.sport === 'HOCKEY';
    const isRugby = input.sport === 'RUGBY';
    const isHandball = input.sport === 'HANDBALL';

    const dayLowerForce: DayTemplate = {
      name: isHockey
        ? 'Tren Inferior, Postura Baja y Core Rotacional'
        : 'Fuerza de Aceleración y Prevención de Isquios',
      description: isHockey
        ? 'Fortalece glúteos, cuádriceps y estabilidad lumbar para sostener la postura baja del hockey.'
        : 'Desarrolla fuerza de empuje, desaceleración y protección de isquiotibiales/aductores.',
      focusTag: 'Tren inferior y prevención',
      slots: [
        {
          keywords: ['squat', 'sentadilla', 'goblet'],
          targetMuscles: ['quads', 'glutes'],
          preferCompound: true,
        },
        {
          keywords: ['romanian', 'rumano'],
          targetMuscles: ['hamstrings', 'glutes'],
          preferCompound: true,
          note: 'Enfócate en la fase excéntrica controlada para blindar isquiotibiales.',
        },
        {
          keywords: ['bulgarian', 'búlgara', 'lunge', 'zancadas'],
          targetMuscles: ['quads', 'glutes'],
          preferCompound: true,
          note: 'Fuerza unilateral para cambios de dirección y frenadas.',
        },
        {
          keywords: ['adduction', 'aducción'],
          targetMuscles: ['adductors'],
          focusOverride: 'PREVENTION',
          note: 'Prevención clave de pubalgia y lesiones inguinales.',
        },
        {
          keywords: isHockey ? ['wood chop', 'pallof'] : ['pallof', 'plank'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
          note: isHockey
            ? 'Transferencia directa al gesto rotacional del stick.'
            : 'Estabilidad central en duelos y giros.',
        },
        {
          keywords: ['leg curl', 'femoral'],
          targetMuscles: ['hamstrings'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['calf', 'talones'],
          targetMuscles: ['calves'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['hip thrust'],
          targetMuscles: ['glutes'],
          preferCompound: true,
        },
      ],
    };

    const dayUpperStrength: DayTemplate = {
      name: isRugby
        ? 'Fuerza de Contacto y Tren Superior'
        : isHandball
          ? 'Tren Superior, Salud de Hombro y Lanzamiento'
          : 'Tren Superior Funcional y Core Anti-Rotación',
      description:
        'Aumenta la fuerza relativa de empuje y tracción protegiendo la articulación del hombro.',
      focusTag: 'Tren superior y core',
      slots: [
        {
          keywords: isRugby ? ['bench press', 'banca'] : ['incline', 'push-up', 'bench'],
          bodyParts: ['chest'],
          preferCompound: true,
        },
        {
          keywords: ['bent over row', 'one arm', 'remo'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['pull-up', 'dominadas', 'pulldown'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['shoulder press', 'militar'],
          bodyParts: ['shoulders'],
          preferCompound: true,
        },
        {
          keywords: isHandball
            ? ['external', 'rotación', 'face pull']
            : ['face pull', 'external'],
          bodyParts: ['shoulders'],
          focusOverride: 'PREVENTION',
          note: 'Protección del manguito rotador y estabilidad escapular.',
        },
        {
          keywords: ['wood chop', 'pallof'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
        {
          keywords: ['farmers', 'granjero'],
          bodyParts: ['cardio', 'lower arms'],
          preferCompound: true,
        },
        {
          keywords: ['curl', 'pushdown'],
          bodyParts: ['upper arms'],
          preferCompound: false,
        },
      ],
    };

    const dayPowerPrevention: DayTemplate = {
      name: 'Potencia Explosiva, Cadera y Estabilidad',
      description:
        'Trabajo explosivo de cadera y piernas combinado con prevención y core rotacional.',
      focusTag: 'Potencia y agilidad',
      slots: [
        {
          keywords: ['box jump', 'saltos', 'swing'],
          bodyParts: ['upper legs'],
          focusOverride: 'POWER',
          note: 'Máxima intención explosiva con descansos completos.',
        },
        {
          keywords: ['hip thrust', 'deadlift', 'peso muerto'],
          targetMuscles: ['glutes'],
          preferCompound: true,
        },
        {
          keywords: ['lunge', 'zancadas', 'bulgarian'],
          targetMuscles: ['quads', 'glutes'],
          preferCompound: true,
        },
        {
          keywords: ['leg curl', 'adduction'],
          targetMuscles: ['hamstrings', 'adductors'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['wood chop', 'pallof'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
        {
          keywords: ['one arm', 'seated row'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['dead bug', 'hanging'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
      ],
    };

    let selectedTemplates: DayTemplate[];
    if (input.daysPerWeek === 1) {
      selectedTemplates = [
        {
          name: `Fuerza Integral para ${sportLabel}`,
          description:
            'Sesión completa combinando tren inferior, prevención, tren superior y core.',
          focusTag: 'Full Body deportivo',
          slots: [
            dayLowerForce.slots[0]!,
            dayLowerForce.slots[1]!,
            dayUpperStrength.slots[0]!,
            dayUpperStrength.slots[1]!,
            dayLowerForce.slots[3]!,
            dayLowerForce.slots[4]!,
            dayUpperStrength.slots[4]!,
          ],
        },
      ];
    } else if (input.daysPerWeek === 2) {
      selectedTemplates = [dayLowerForce, dayUpperStrength];
    } else if (input.daysPerWeek === 3) {
      selectedTemplates = [dayLowerForce, dayUpperStrength, dayPowerPrevention];
    } else {
      const cycle = [
        dayLowerForce,
        dayUpperStrength,
        dayPowerPrevention,
        dayUpperStrength,
        dayLowerForce,
        dayPowerPrevention,
        dayUpperStrength,
      ];
      selectedTemplates = cycle.slice(0, input.daysPerWeek);
    }

    return buildSplitFromTemplates(input, catalog, {
      splitName: `Preparación Física para ${sportLabel} (${input.daysPerWeek}d)`,
      rationale: `Split específico para ${sportLabel}: combina fuerza de tren inferior, prevención de isquiotibiales/aductores, estabilidad de core y fuerza funcional de tren superior ajustada a tu tiempo.`,
      dayTemplates: selectedTemplates,
    });
  }
}
