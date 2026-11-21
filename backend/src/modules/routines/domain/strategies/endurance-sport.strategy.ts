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

export class EnduranceSportStrategy implements IRoutineGenerationStrategy {
  public readonly supportedSports: readonly SportType[] = [
    'CYCLING',
    'RUNNING',
    'TRIATHLON',
  ];

  public generate(
    input: RoutineGenerationInput,
    catalog: ExerciseEntity[],
  ): GeneratedSplitPlan {
    const sportLabel = SPORT_LABELS[input.sport];
    const isTriathlon = input.sport === 'TRIATHLON';
    const isRunning = input.sport === 'RUNNING';

    const dayA: DayTemplate = {
      name: 'Fuerza Tren Inferior Unilateral y Core',
      description:
        'Mejora la estabilidad pélvica, la transferencia de fuerza por pierna y la economía de movimiento.',
      focusTag: 'Fuerza funcional',
      slots: [
        {
          keywords: ['bulgarian', 'búlgara', 'split squat'],
          targetMuscles: ['quads', 'glutes'],
          preferCompound: true,
          note: 'Prioriza control de rodilla y estabilidad de cadera.',
        },
        {
          keywords: ['romanian', 'rumano'],
          targetMuscles: ['hamstrings', 'glutes'],
          preferCompound: true,
          note: 'Control excéntrico para proteger isquiotibiales.',
        },
        {
          keywords: ['calf', 'talones'],
          targetMuscles: ['calves'],
          focusOverride: 'PREVENTION',
          note: isRunning
            ? 'Clave para rigidez y prevención del tendón de Aquiles.'
            : 'Estabilidad de tobillo y transmisión en el pedaleo.',
        },
        {
          keywords: ['pallof', 'plank', 'plancha'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
          note: 'Core anti-rotación para postura eficiente.',
        },
        {
          keywords: ['row', 'remo', 'pulldown'],
          bodyParts: ['back'],
          preferCompound: true,
          note: 'Postura de espalda alta para tolerar sesiones largas.',
        },
        {
          keywords: ['hip thrust', 'glute'],
          targetMuscles: ['glutes'],
          preferCompound: true,
        },
        {
          keywords: ['dead bug', 'hanging'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
        {
          keywords: ['adduction', 'aducción'],
          targetMuscles: ['adductors'],
          focusOverride: 'PREVENTION',
        },
      ],
    };

    const dayB: DayTemplate = {
      name: isTriathlon
        ? 'Fuerza Global, Tracción y Estabilidad'
        : 'Cadena Posterior, Postura y Prevención',
      description:
        'Fortalece glúteos, espalda y estabilizadores para evitar fatiga postural y lesiones por sobreuso.',
      focusTag: 'Prevención y postura',
      slots: [
        {
          keywords: ['squat', 'sentadilla', 'leg press', 'prensa'],
          targetMuscles: ['quads'],
          preferCompound: true,
        },
        {
          keywords: ['hip thrust', 'deadlift', 'peso muerto'],
          targetMuscles: ['glutes', 'hamstrings'],
          preferCompound: true,
        },
        {
          keywords: isTriathlon
            ? ['pulldown', 'pull-up', 'pullover']
            : ['seated row', 'one arm', 'remo'],
          bodyParts: ['back'],
          preferCompound: true,
          note: isTriathlon
            ? 'Transferencia directa al segmento de natación.'
            : 'Refuerzo postural de espalda.',
        },
        {
          keywords: ['push-up', 'flexiones', 'incline', 'press'],
          bodyParts: ['chest', 'shoulders'],
          preferCompound: true,
        },
        {
          keywords: ['face pull', 'external', 'rotación'],
          bodyParts: ['shoulders'],
          focusOverride: 'PREVENTION',
          note: 'Salud de hombros y cintura escapular.',
        },
        {
          keywords: ['leg curl', 'femoral'],
          targetMuscles: ['hamstrings'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['plank', 'plancha', 'dead bug'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
        {
          keywords: ['lunge', 'zancadas'],
          targetMuscles: ['glutes', 'quads'],
          preferCompound: true,
        },
      ],
    };

    const dayC: DayTemplate = {
      name: 'Potencia Ligera, Core y Prevención de Lesiones',
      description:
        'Sesión de baja fatiga residual orientada a reactividad, estabilidad de cadera y core.',
      focusTag: 'Core y prevención',
      slots: [
        {
          keywords: ['swing', 'box jump', 'saltos'],
          bodyParts: ['upper legs'],
          focusOverride: 'POWER',
          note: 'Ejecución limpia y explosiva sin llegar al fallo.',
        },
        {
          keywords: ['lunge', 'zancadas', 'goblet'],
          targetMuscles: ['glutes', 'quads'],
          preferCompound: true,
        },
        {
          keywords: ['adduction', 'aducción', 'leg curl'],
          targetMuscles: ['adductors', 'hamstrings'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['calf', 'talones'],
          targetMuscles: ['calves'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['pallof', 'wood chop'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
        {
          keywords: ['face pull', 'pulldown'],
          bodyParts: ['shoulders', 'back'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['dead bug', 'plank'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
      ],
    };

    const dayUpper: DayTemplate = {
      name: 'Tren Superior Postural y Core',
      description:
        'Mantiene fuerza relativa de tren superior sin interferir con la recuperación de piernas.',
      focusTag: 'Tren superior',
      slots: [
        {
          keywords: ['pulldown', 'pull-up', 'dominadas'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['incline', 'push-up', 'bench'],
          bodyParts: ['chest'],
          preferCompound: true,
        },
        {
          keywords: ['seated row', 'one arm'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['shoulder press', 'militar'],
          bodyParts: ['shoulders'],
          preferCompound: true,
        },
        {
          keywords: ['face pull', 'external'],
          bodyParts: ['shoulders'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['pallof', 'plank'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
      ],
    };

    const allDays = [dayA, dayB, dayC, dayUpper, dayA, dayC, dayB];
    const selectedTemplates = allDays.slice(0, input.daysPerWeek);

    const splitName =
      input.daysPerWeek <= 2
        ? `Fuerza Funcional para ${sportLabel} (${input.daysPerWeek}d)`
        : input.daysPerWeek === 3
          ? `Fuerza + Prevención para ${sportLabel} (3 días)`
          : `Fuerza Complementaria y Core para ${sportLabel} (${input.daysPerWeek}d)`;

    return buildSplitFromTemplates(input, catalog, {
      splitName,
      rationale: `Plan diseñado para ${sportLabel}: prioriza fuerza unilateral de tren inferior, cadena posterior, gemelos y core para mejorar tu rendimiento y prevenir lesiones sin sobrecargar tus sesiones específicas del deporte.`,
      dayTemplates: selectedTemplates,
    });
  }
}
