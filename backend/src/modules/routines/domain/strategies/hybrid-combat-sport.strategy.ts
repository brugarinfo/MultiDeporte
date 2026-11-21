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

export class HybridCombatSportStrategy implements IRoutineGenerationStrategy {
  public readonly supportedSports: readonly SportType[] = [
    'HYROX',
    'CROSS_TRAINING',
    'MARTIAL_ARTS',
  ];

  public generate(
    input: RoutineGenerationInput,
    catalog: ExerciseEntity[],
  ): GeneratedSplitPlan {
    const sportLabel = SPORT_LABELS[input.sport];
    const isHyrox = input.sport === 'HYROX';
    const isMartial = input.sport === 'MARTIAL_ARTS';

    const dayEngineLower: DayTemplate = {
      name: isHyrox
        ? 'Estaciones de Pierna: Trineo, Zancadas y Wall Balls'
        : isMartial
          ? 'Potencia de Cadera, Piernas y Core Rotacional'
          : 'Fuerza Compuesta de Tren Inferior y Motor',
      description: isHyrox
        ? 'Simula la demanda de Sled Push/Pull, Sandbag Lunges y Wall Balls con fuerza-resistencia.'
        : 'Base de fuerza explosiva de piernas y cadera con transferencia atlética.',
      focusTag: isHyrox ? 'Hyrox Piernas' : 'Potencia y piernas',
      slots: [
        {
          keywords: isHyrox
            ? ['leg press', 'prensa', 'squat']
            : ['squat', 'sentadilla'],
          targetMuscles: ['quads'],
          preferCompound: true,
          note: isHyrox ? 'Transferencia directa al Sled Push.' : undefined,
        },
        {
          keywords: ['lunge', 'zancadas', 'bulgarian'],
          targetMuscles: ['glutes', 'quads'],
          preferCompound: true,
          note: isHyrox ? 'Transferencia directa a Sandbag Lunges.' : undefined,
        },
        {
          keywords: isHyrox
            ? ['wall ball', 'thruster']
            : ['swing', 'box jump', 'thruster'],
          bodyParts: ['cardio', 'upper legs'],
          focusOverride: isHyrox ? 'CONDITIONING' : 'POWER',
        },
        {
          keywords: ['romanian', 'deadlift', 'peso muerto'],
          targetMuscles: ['hamstrings', 'glutes'],
          preferCompound: true,
        },
        {
          keywords: ['farmers', 'granjero'],
          bodyParts: ['cardio', 'lower arms'],
          focusOverride: isHyrox ? 'CONDITIONING' : undefined,
          note: isHyrox ? 'Específico para la estación de Farmers Carry.' : undefined,
        },
        {
          keywords: isMartial ? ['wood chop', 'pallof'] : ['plank', 'hanging'],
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

    const dayPullPushHybrid: DayTemplate = {
      name: isHyrox
        ? 'Tracción SkiErg/Remo, Empuje y Carries'
        : isMartial
          ? 'Tren Superior Explosivo, Guardia y Tracción'
          : 'Empuje, Tracción y Capacidad de Trabajo',
      description: isHyrox
        ? 'Fortalece dorsales, hombros, agarre y empuje para sostener ritmo en SkiErg, Rowing y Burpees.'
        : 'Combina empuje y tracción compuesta con estabilidad de hombros y core.',
      focusTag: isHyrox ? 'Hyrox Upper & Pull' : 'Tren superior funcional',
      slots: [
        {
          keywords: isHyrox
            ? ['straight arm', 'pullover', 'pulldown']
            : ['pull-up', 'dominadas', 'pulldown'],
          bodyParts: ['back'],
          preferCompound: true,
          note: isHyrox ? 'Transferencia directa al gesto del SkiErg.' : undefined,
        },
        {
          keywords: ['seated row', 'bent over row', 'remo'],
          bodyParts: ['back'],
          preferCompound: true,
          note: isHyrox ? 'Transferencia al remo indoor y Sled Pull.' : undefined,
        },
        {
          keywords: isMartial ? ['push-up', 'incline', 'bench'] : ['thruster', 'shoulder press'],
          bodyParts: ['chest', 'shoulders', 'cardio'],
          preferCompound: true,
        },
        {
          keywords: ['bench press', 'push-up', 'incline'],
          bodyParts: ['chest'],
          preferCompound: true,
        },
        {
          keywords: ['farmers', 'granjero'],
          bodyParts: ['cardio', 'lower arms'],
          focusOverride: 'CONDITIONING',
        },
        {
          keywords: ['face pull', 'external'],
          bodyParts: ['shoulders'],
          focusOverride: 'PREVENTION',
        },
        {
          keywords: ['wood chop', 'hanging', 'plank'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
      ],
    };

    const dayFullHybrid: DayTemplate = {
      name: isHyrox
        ? 'Circuito de Fuerza-Resistencia Hyrox'
        : 'Full Body Funcional y Acondicionamiento',
      description:
        'Sesión de cuerpo completo enfocada en densidad de trabajo, transiciones limpias y resistencia muscular.',
      focusTag: 'Híbrido total',
      slots: [
        {
          keywords: ['thruster', 'wall ball', 'goblet'],
          bodyParts: ['cardio', 'upper legs'],
          focusOverride: 'CONDITIONING',
        },
        {
          keywords: ['deadlift', 'swing', 'peso muerto'],
          targetMuscles: ['glutes', 'hamstrings'],
          preferCompound: true,
        },
        {
          keywords: ['pull-up', 'seated row', 'straight arm'],
          bodyParts: ['back'],
          preferCompound: true,
        },
        {
          keywords: ['push-up', 'shoulder press'],
          bodyParts: ['chest', 'shoulders'],
          preferCompound: true,
        },
        {
          keywords: ['farmers', 'granjero'],
          bodyParts: ['cardio', 'lower arms'],
          focusOverride: 'CONDITIONING',
        },
        {
          keywords: ['lunge', 'zancadas'],
          targetMuscles: ['glutes', 'quads'],
          preferCompound: true,
        },
        {
          keywords: ['hanging', 'pallof', 'wood chop'],
          bodyParts: ['waist'],
          focusOverride: 'CORE',
        },
      ],
    };

    const sequence =
      input.daysPerWeek === 1
        ? [dayFullHybrid]
        : input.daysPerWeek === 2
          ? [dayEngineLower, dayPullPushHybrid]
          : [
              dayEngineLower,
              dayPullPushHybrid,
              dayFullHybrid,
              dayEngineLower,
              dayPullPushHybrid,
              dayFullHybrid,
              dayPullPushHybrid,
            ].slice(0, input.daysPerWeek);

    return buildSplitFromTemplates(input, catalog, {
      splitName: `Fuerza Híbrida para ${sportLabel} (${input.daysPerWeek}d)`,
      rationale: `Programación específica para ${sportLabel}: combina fuerza compuesta de piernas, tracción dorsal, empujes verticales, carries de agarre y core para maximizar tu capacidad de trabajo bajo fatiga.`,
      dayTemplates: sequence,
    });
  }
}
