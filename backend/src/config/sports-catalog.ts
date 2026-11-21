import type { ExperienceLevel, SportType, TrainingGoal } from '@prisma/client';

export interface SportMetadata {
  code: SportType;
  label: string;
  category:
    | 'Resistencia'
    | 'Equipo y Campo'
    | 'Red, Raqueta y Salto'
    | 'Híbrido y Combate'
    | 'Fuerza y Gimnasio';
  description: string;
}

export const SPORTS_CATALOG: readonly SportMetadata[] = [
  // Resistencia
  {
    code: 'CYCLING',
    label: 'Ciclismo',
    category: 'Resistencia',
    description: 'Fuerza de tren inferior, estabilidad pélvica, core y prevención de rodilla.',
  },
  {
    code: 'RUNNING',
    label: 'Running / Atletismo',
    category: 'Resistencia',
    description: 'Fuerza unilateral, gemelos/tendón de Aquiles, cadera y economía de carrera.',
  },
  {
    code: 'SWIMMING',
    label: 'Natación',
    category: 'Resistencia',
    description: 'Tracción dorsal, salud escapular y de hombros, core anti-extensión y patada.',
  },
  {
    code: 'TRIATHLON',
    label: 'Triatlón',
    category: 'Resistencia',
    description: 'Balance de fuerza resistente en tren inferior, espalda/hombros y core integral.',
  },
  {
    code: 'ROWING',
    label: 'Remo',
    category: 'Resistencia',
    description: 'Potencia de empuje de piernas, tracción de espalda y resistencia de cadena posterior.',
  },

  // Equipo y Campo
  {
    code: 'FOOTBALL',
    label: 'Fútbol',
    category: 'Equipo y Campo',
    description: 'Prevención de isquiotibiales/aductores, aceleración, cambios de dirección y core.',
  },
  {
    code: 'HOCKEY',
    label: 'Hockey',
    category: 'Equipo y Campo',
    description: 'Postura baja sostenida, fuerza de glúteos y lumbar, core rotacional y tren inferior.',
  },
  {
    code: 'RUGBY',
    label: 'Rugby',
    category: 'Equipo y Campo',
    description: 'Fuerza máxima, potencia de contacto, estabilidad de hombros/cuello y piernas.',
  },
  {
    code: 'BASKETBALL',
    label: 'Básquetbol',
    category: 'Equipo y Campo',
    description: 'Salto vertical, control de aterrizaje, estabilidad de tobillo/rodilla y tren superior.',
  },
  {
    code: 'HANDBALL',
    label: 'Handball',
    category: 'Equipo y Campo',
    description: 'Potencia de lanzamiento, salud de hombro, salto y estabilidad de rodilla.',
  },

  // Red, Raqueta y Salto
  {
    code: 'VOLLEYBALL',
    label: 'Vóley',
    category: 'Red, Raqueta y Salto',
    description: 'Potencia de salto vertical, amortiguación de rodillas y estabilidad de hombro/manguito.',
  },
  {
    code: 'TENNIS',
    label: 'Tenis',
    category: 'Red, Raqueta y Salto',
    description: 'Potencia rotacional del core, desplazamientos laterales y prevención de hombro/codo.',
  },
  {
    code: 'PADEL',
    label: 'Pádel',
    category: 'Red, Raqueta y Salto',
    description: 'Agilidad en espacios cortos, fuerza unilateral de piernas, core rotacional y hombro.',
  },

  // Híbrido y Combate
  {
    code: 'HYROX',
    label: 'Hyrox',
    category: 'Híbrido y Combate',
    description: 'Fuerza-resistencia total: empuje/arrastre de piernas, dorsales, hombros, carries y core.',
  },
  {
    code: 'CROSS_TRAINING',
    label: 'Cross Training / Funcional',
    category: 'Híbrido y Combate',
    description: 'Capacidad de trabajo multicomponente, fuerza compuesta, empuje vertical y core.',
  },
  {
    code: 'MARTIAL_ARTS',
    label: 'Artes Marciales / Boxeo',
    category: 'Híbrido y Combate',
    description: 'Fuerza explosiva, potencia rotacional de cadera/core, hombros y resistencia muscular.',
  },

  // Fuerza y Gimnasio
  {
    code: 'BODYBUILDING',
    label: 'Musculación / Hipertrofia',
    category: 'Fuerza y Gimnasio',
    description: 'Desarrollo muscular equilibrado por volumen efectivo semanal en todos los grupos.',
  },
  {
    code: 'POWERLIFTING',
    label: 'Powerlifting / Fuerza',
    category: 'Fuerza y Gimnasio',
    description: 'Progresión en sentadilla, press de banca, peso muerto y accesorios de fuerza máxima.',
  },
] as const;

export const SPORT_LABELS: Record<SportType, string> = Object.fromEntries(
  SPORTS_CATALOG.map((sport) => [sport.code, sport.label]),
) as Record<SportType, string>;

export const GOAL_LABELS: Record<TrainingGoal, string> = {
  STRENGTH: 'Fuerza máxima',
  HYPERTROPHY: 'Hipertrofia / Masa muscular',
  ENDURANCE: 'Resistencia muscular',
  POWER: 'Potencia y explosividad',
  INJURY_PREVENTION: 'Prevención de lesiones',
  GENERAL_FITNESS: 'Acondicionamiento general',
};

export const LEVEL_LABELS: Record<ExperienceLevel, string> = {
  BEGINNER: 'Principiante',
  INTERMEDIATE: 'Intermedio',
  ADVANCED: 'Avanzado',
};
