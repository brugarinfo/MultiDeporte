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

export class StrengthGymStrategy implements IRoutineGenerationStrategy {
  public readonly supportedSports: readonly SportType[] = [
    'BODYBUILDING',
    'POWERLIFTING',
  ];

  public generate(
    input: RoutineGenerationInput,
    catalog: ExerciseEntity[],
  ): GeneratedSplitPlan {
    const sportLabel = SPORT_LABELS[input.sport];
    const isPowerlifting = input.sport === 'POWERLIFTING';

    const fullBodyA: DayTemplate = {
      name: 'Cuerpo Completo A (Sentadilla y Empuje)',
      description: 'Sesión global con énfasis en sentadilla, press de pecho y tracción.',
      focusTag: 'Full Body',
      slots: [
        { keywords: ['full squat', 'sentadilla trasera'], targetMuscles: ['quads'], preferCompound: true },
        { keywords: ['bench press', 'banca'], targetMuscles: ['pectorals'], preferCompound: true },
        { keywords: ['bent over row', 'seated row'], bodyParts: ['back'], preferCompound: true },
        { keywords: ['romanian', 'rumano'], targetMuscles: ['hamstrings'], preferCompound: true },
        { keywords: ['shoulder press', 'lateral raise'], bodyParts: ['shoulders'] },
        { keywords: ['curl', 'bíceps'], targetMuscles: ['biceps'] },
        { keywords: ['plank', 'hanging'], bodyParts: ['waist'], focusOverride: 'CORE' },
      ],
    };

    const fullBodyB: DayTemplate = {
      name: 'Cuerpo Completo B (Peso Muerto y Tracción)',
      description: 'Sesión global enfocada en cadena posterior, espalda y hombros.',
      focusTag: 'Full Body',
      slots: [
        { keywords: ['barbell deadlift', 'peso muerto convencional'], targetMuscles: ['glutes', 'hamstrings'], preferCompound: true },
        { keywords: ['incline', 'press inclinado'], targetMuscles: ['pectorals'], preferCompound: true },
        { keywords: ['pull-up', 'pulldown'], targetMuscles: ['lats'], preferCompound: true },
        { keywords: ['bulgarian', 'leg press'], targetMuscles: ['quads'], preferCompound: true },
        { keywords: ['face pull', 'lateral raise'], bodyParts: ['shoulders'] },
        { keywords: ['pushdown', 'tríceps'], targetMuscles: ['triceps'] },
        { keywords: ['pallof', 'dead bug'], bodyParts: ['waist'], focusOverride: 'CORE' },
      ],
    };

    const pushDay: DayTemplate = {
      name: 'Empuje (Pecho, Hombros y Tríceps)',
      description: 'Volumen enfocado en patrones de empuje horizontal y vertical.',
      focusTag: 'Push',
      slots: [
        { keywords: ['bench press', 'banca'], targetMuscles: ['pectorals'], preferCompound: true },
        { keywords: ['incline', 'press inclinado'], targetMuscles: ['pectorals'], preferCompound: true },
        { keywords: ['shoulder press', 'militar'], targetMuscles: ['delts'], preferCompound: true },
        { keywords: ['fly', 'aperturas', 'push-up'], targetMuscles: ['pectorals'] },
        { keywords: ['lateral raise', 'elevaciones'], targetMuscles: ['delts'] },
        { keywords: ['pushdown', 'tríceps'], targetMuscles: ['triceps'] },
        { keywords: ['face pull'], bodyParts: ['shoulders'], focusOverride: 'PREVENTION' },
      ],
    };

    const pullDay: DayTemplate = {
      name: 'Tracción (Espalda, Posterior y Bíceps)',
      description: 'Desarrollo completo de dorsales, espalda alta, deltoide posterior y bíceps.',
      focusTag: 'Pull',
      slots: [
        { keywords: isPowerlifting ? ['barbell deadlift'] : ['pull-up', 'dominadas'], bodyParts: ['back', 'upper legs'], preferCompound: true },
        { keywords: ['bent over row', 'remo inclinado'], bodyParts: ['back'], preferCompound: true },
        { keywords: ['pulldown', 'jalón'], targetMuscles: ['lats'], preferCompound: true },
        { keywords: ['seated row', 'one arm'], bodyParts: ['back'], preferCompound: true },
        { keywords: ['face pull'], bodyParts: ['shoulders'] },
        { keywords: ['curl', 'bíceps'], targetMuscles: ['biceps'] },
        { keywords: ['hanging', 'plank'], bodyParts: ['waist'], focusOverride: 'CORE' },
      ],
    };

    const legsDay: DayTemplate = {
      name: 'Pierna Completa (Cuádriceps, Isquios y Glúteos)',
      description: 'Trabajo completo de tren inferior combinando compuestos pesados y accesorios.',
      focusTag: 'Legs',
      slots: [
        { keywords: ['full squat', 'sentadilla trasera'], targetMuscles: ['quads'], preferCompound: true },
        { keywords: ['romanian', 'rumano'], targetMuscles: ['hamstrings'], preferCompound: true },
        { keywords: ['leg press', 'bulgarian'], targetMuscles: ['quads'], preferCompound: true },
        { keywords: ['hip thrust'], targetMuscles: ['glutes'], preferCompound: true },
        { keywords: ['leg curl', 'femoral'], targetMuscles: ['hamstrings'] },
        { keywords: ['leg extension', 'extensión'], targetMuscles: ['quads'] },
        { keywords: ['calf', 'talones'], targetMuscles: ['calves'] },
      ],
    };

    const upperDay: DayTemplate = {
      name: 'Torso (Pecho, Espalda, Hombros y Brazos)',
      description: 'Equilibrio entre empujes y tracciones del tren superior.',
      focusTag: 'Upper',
      slots: [
        { keywords: ['bench press', 'incline'], bodyParts: ['chest'], preferCompound: true },
        { keywords: ['bent over row', 'seated row'], bodyParts: ['back'], preferCompound: true },
        { keywords: ['shoulder press', 'militar'], bodyParts: ['shoulders'], preferCompound: true },
        { keywords: ['pull-up', 'pulldown'], bodyParts: ['back'], preferCompound: true },
        { keywords: ['lateral raise', 'face pull'], bodyParts: ['shoulders'] },
        { keywords: ['curl', 'bíceps'], targetMuscles: ['biceps'] },
        { keywords: ['pushdown', 'tríceps'], targetMuscles: ['triceps'] },
      ],
    };

    let selectedTemplates: DayTemplate[];
    let splitLabel: string;

    if (input.daysPerWeek === 1) {
      selectedTemplates = [fullBodyA];
      splitLabel = 'Full Body (1 día)';
    } else if (input.daysPerWeek === 2) {
      selectedTemplates = [fullBodyA, fullBodyB];
      splitLabel = 'Full Body A / B (2 días)';
    } else if (input.daysPerWeek === 3) {
      if (input.experienceLevel === 'BEGINNER') {
        selectedTemplates = [fullBodyA, fullBodyB, fullBodyA];
        splitLabel = 'Full Body 3 días';
      } else {
        selectedTemplates = [pushDay, pullDay, legsDay];
        splitLabel = 'Empuje / Tracción / Pierna (PPL 3 días)';
      }
    } else if (input.daysPerWeek === 4) {
      selectedTemplates = [upperDay, legsDay, upperDay, legsDay];
      splitLabel = 'Torso / Pierna (Upper / Lower 4 días)';
    } else if (input.daysPerWeek === 5) {
      selectedTemplates = [pushDay, pullDay, legsDay, upperDay, legsDay];
      splitLabel = 'PPL + Torso / Pierna (5 días)';
    } else {
      selectedTemplates = [
        pushDay,
        pullDay,
        legsDay,
        pushDay,
        pullDay,
        legsDay,
        upperDay,
      ].slice(0, input.daysPerWeek);
      splitLabel = `Empuje / Tracción / Pierna (${input.daysPerWeek} días)`;
    }

    return buildSplitFromTemplates(input, catalog, {
      splitName: `${sportLabel} · ${splitLabel}`,
      rationale: isPowerlifting
        ? 'Plan estructurado alrededor de los levantamientos básicos (sentadilla, banca y peso muerto) con accesorios para corregir puntos débiles y progresar en carga.'
        : 'División semanal optimizada para maximizar el volumen efectivo por grupo muscular con recuperación adecuada y ajuste exacto a tu duración de sesión.',
      dayTemplates: selectedTemplates,
    });
  }
}
