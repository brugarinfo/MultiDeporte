const EXACT_EXERCISE_NAME_ES: Record<string, string> = {
  '3/4 sit-up': 'Abdominales 3/4 (Sit-up)',
  '45° side bend': 'Flexión lateral a 45°',
  'air bike': 'Bicicleta abdominal aérea',
  'alternate heel touchers': 'Toques alternos de talones',
  'alternate lateral pulldown': 'Jalón lateral alterno en polea',
  'arnold press': 'Press Arnold con mancuernas',
  'barbell bench press': 'Press de banca plano con barra',
  'barbell bent over row': 'Remo inclinado con barra',
  'barbell curl': 'Curl de bíceps con barra',
  'barbell deadlift': 'Peso muerto convencional con barra',
  'barbell decline bench press': 'Press de banca declinado con barra',
  'barbell front squat': 'Sentadilla frontal con barra',
  'barbell full squat': 'Sentadilla trasera completa con barra',
  'barbell good morning': 'Buenos días con barra',
  'barbell hip thrust': 'Empuje de cadera (Hip Thrust) con barra',
  'barbell incline bench press': 'Press inclinado con barra',
  'barbell lunge': 'Zancada con barra',
  'barbell military press': 'Press militar con barra',
  'barbell overhead press': 'Press militar con barra',
  'barbell romanian deadlift': 'Peso muerto rumano con barra',
  'barbell shrug': 'Encogimiento de trapecios con barra',
  'barbell squat': 'Sentadilla con barra',
  'barbell sumo deadlift': 'Peso muerto sumo con barra',
  'barbell upright row': 'Remo al mentón con barra',
  'bench dip on floor': 'Fondos de tríceps en suelo',
  'bulgarian split squat': 'Sentadilla búlgara',
  'burpee': 'Burpee',
  'cable crunch': 'Crunch abdominal en polea',
  'cable face pull': 'Face Pull en polea',
  'cable fly': 'Aperturas de pecho en polea',
  'cable lat pulldown': 'Jalón al pecho en polea alta',
  'cable pallof press': 'Press Pallof en polea (anti-rotación)',
  'cable pushdown': 'Extensión de tríceps en polea',
  'cable seated row': 'Remo sentado en polea baja',
  'cable wood chop': 'Leñador rotacional en polea',
  'chest dip': 'Fondos en paralelas para pecho',
  'chin-up': 'Dominadas supinas (Chin-up)',
  'chin-ups': 'Dominadas supinas (Chin-ups)',
  'dead bug': 'Dead Bug (estabilidad lumbar)',
  'dumbbell alternate biceps curl': 'Curl de bíceps alterno con mancuernas',
  'dumbbell bench press': 'Press de banca con mancuernas',
  'dumbbell biceps curl': 'Curl de bíceps con mancuernas',
  'dumbbell bulgarian split squat': 'Sentadilla búlgara con mancuernas',
  'dumbbell fly': 'Aperturas de pecho con mancuernas',
  'dumbbell goblet squat': 'Sentadilla Goblet con mancuerna',
  'dumbbell hammer curl': 'Curl martillo con mancuernas',
  'dumbbell incline bench press': 'Press inclinado con mancuernas',
  'dumbbell lateral raise': 'Elevaciones laterales con mancuernas',
  'dumbbell lunge': 'Zancadas con mancuernas',
  'dumbbell one arm bent-over row': 'Remo unilateral con mancuerna',
  'dumbbell romanian deadlift': 'Peso muerto rumano con mancuernas',
  'dumbbell seated shoulder press': 'Press de hombros sentado con mancuernas',
  'dumbbell shrug': 'Encogimiento de trapecios con mancuernas',
  'front plank': 'Plancha frontal isométrica',
  'hanging knee raise': 'Elevación de rodillas colgado',
  'hanging leg raise': 'Elevación de piernas colgado',
  'hyperextension': 'Hiperextensión lumbar',
  'jump rope': 'Salto a la soga',
  'jump squat': 'Sentadilla con salto',
  'kettlebell goblet squat': 'Sentadilla Goblet con kettlebell',
  'kettlebell swing': 'Swing con kettlebell',
  'lever leg extension': 'Extensión de cuádriceps en máquina',
  'lever lying leg curl': 'Curl femoral tumbado en máquina',
  'mountain climber': 'Escaladores (Mountain Climber)',
  'pull-up': 'Dominadas pronas',
  'push-up': 'Flexiones de brazos',
  'russian twist': 'Giro ruso (oblicuos)',
  'side plank': 'Plancha lateral',
  'sled 45° leg press': 'Prensa de piernas a 45°',
  'sled 45 degree leg press': 'Prensa de piernas a 45°',
  'standing calf raise': 'Elevación de talones de pie (gemelos)',
  'triceps dip': 'Fondos de tríceps',
};

const EQUIPMENT_PREFIXES: Array<[RegExp, string]> = [
  [/^olympic barbell\s+/i, 'con barra olímpica'],
  [/^ez barbell\s+/i, 'con barra Z'],
  [/^trap bar\s+/i, 'con barra hexagonal'],
  [/^barbell\s+/i, 'con barra'],
  [/^dumbbell\s+/i, 'con mancuernas'],
  [/^kettlebell\s+/i, 'con kettlebell'],
  [/^cable\s+/i, 'en polea'],
  [/^smith\s+/i, 'en máquina Smith'],
  [/^lever\s+/i, 'en máquina'],
  [/^sled\s+/i, 'en prensa'],
  [/^resistance band\s+/i, 'con banda elástica'],
  [/^band\s+/i, 'con banda'],
  [/^medicine ball\s+/i, 'con balón medicinal'],
  [/^stability ball\s+/i, 'con fitball'],
  [/^bosu ball\s+/i, 'en Bosu'],
  [/^assisted\s+/i, 'asistido'],
  [/^weighted\s+/i, 'con lastre'],
  [/^bodyweight\s+/i, 'con peso corporal'],
  [/^body weight\s+/i, 'con peso corporal'],
  [/^suspended\s+/i, 'en suspensión'],
  [/^wheel roller\s+/i, 'con rueda abdominal'],
  [/^rope\s+/i, 'con cuerda'],
];

const PHRASE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bincline bench press\b/gi, 'press de banca inclinado'],
  [/\bdecline bench press\b/gi, 'press de banca declinado'],
  [/\bbench press\b/gi, 'press de banca'],
  [/\bchest press\b/gi, 'press de pecho'],
  [/\bshoulder press\b/gi, 'press de hombros'],
  [/\bmilitary press\b/gi, 'press militar'],
  [/\boverhead press\b/gi, 'press militar'],
  [/\bfrench press\b/gi, 'press francés'],
  [/\bskull crusher\b/gi, 'press francés (rompecráneos)'],
  [/\bleg press\b/gi, 'prensa de piernas'],
  [/\bleg extension\b/gi, 'extensión de cuádriceps'],
  [/\bleg curl\b/gi, 'curl femoral'],
  [/\bhamstring curl\b/gi, 'curl femoral'],
  [/\bcalf raise\b/gi, 'elevación de gemelos'],
  [/\bcalf press\b/gi, 'empuje de gemelos'],
  [/\bhip thrust\b/gi, 'empuje de cadera (Hip Thrust)'],
  [/\bglute bridge\b/gi, 'puente de glúteos'],
  [/\bhip abduction\b/gi, 'abducción de cadera'],
  [/\bhip adduction\b/gi, 'aducción de cadera'],
  [/\bromanian deadlift\b/gi, 'peso muerto rumano'],
  [/\bstiff leg deadlift\b/gi, 'peso muerto piernas rígidas'],
  [/\bsumo deadlift\b/gi, 'peso muerto sumo'],
  [/\bdeadlift\b/gi, 'peso muerto'],
  [/\bgood morning\b/gi, 'buenos días'],
  [/\bbulgarian split squat\b/gi, 'sentadilla búlgara'],
  [/\bsplit squat\b/gi, 'sentadilla dividida'],
  [/\bfront squat\b/gi, 'sentadilla frontal'],
  [/\bhack squat\b/gi, 'sentadilla Hack'],
  [/\bgoblet squat\b/gi, 'sentadilla Goblet'],
  [/\bsumo squat\b/gi, 'sentadilla sumo'],
  [/\bfull squat\b/gi, 'sentadilla profunda'],
  [/\bjump squat\b/gi, 'sentadilla con salto'],
  [/\bsquat\b/gi, 'sentadilla'],
  [/\bstep[- ]?up\b/gi, 'subida al cajón'],
  [/\blunge\b/gi, 'zancada'],
  [/\blat pulldown\b/gi, 'jalón al pecho'],
  [/\bpulldown\b/gi, 'jalón en polea'],
  [/\bbent[- ]?over row\b/gi, 'remo inclinado'],
  [/\bseated row\b/gi, 'remo sentado'],
  [/\bupright row\b/gi, 'remo al mentón'],
  [/\bt-bar row\b/gi, 'remo en barra T'],
  [/\binverted row\b/gi, 'remo invertido'],
  [/\brow\b/gi, 'remo'],
  [/\bpull[- ]?up\b/gi, 'dominadas'],
  [/\bchin[- ]?up\b/gi, 'dominadas supinas'],
  [/\bpush[- ]?up\b/gi, 'flexiones'],
  [/\bpushdown\b/gi, 'extensión de tríceps'],
  [/\bpreacher curl\b/gi, 'curl en banco Scott'],
  [/\bconcentration curl\b/gi, 'curl concentrado'],
  [/\bhammer curl\b/gi, 'curl martillo'],
  [/\bwrist curl\b/gi, 'curl de muñeca'],
  [/\bbiceps? curl\b/gi, 'curl de bíceps'],
  [/\bcurl\b/gi, 'curl'],
  [/\btriceps? extension\b/gi, 'extensión de tríceps'],
  [/\btriceps? dip\b/gi, 'fondos de tríceps'],
  [/\bchest dip\b/gi, 'fondos de pecho'],
  [/\bdips?\b/gi, 'fondos'],
  [/\blateral raise\b/gi, 'elevación lateral'],
  [/\bfront raise\b/gi, 'elevación frontal'],
  [/\brear delt\b/gi, 'deltoides posterior'],
  [/\bface pull\b/gi, 'face pull'],
  [/\bchest fly\b/gi, 'aperturas de pecho'],
  [/\bfly\b/gi, 'aperturas'],
  [/\bshrug\b/gi, 'encogimiento de trapecios'],
  [/\bwood ?chop\b/gi, 'leñador rotacional'],
  [/\bsit[- ]?up\b/gi, 'abdominales'],
  [/\bcrunch\b/gi, 'crunch abdominal'],
  [/\bleg raise\b/gi, 'elevación de piernas'],
  [/\bknee raise\b/gi, 'elevación de rodillas'],
  [/\bside bend\b/gi, 'flexión lateral'],
  [/\bplank\b/gi, 'plancha'],
  [/\bhyperextension\b/gi, 'hiperextensión'],
  [/\bback extension\b/gi, 'extensión lumbar'],
  [/\bexternal rotation\b/gi, 'rotación externa'],
  [/\binternal rotation\b/gi, 'rotación interna'],
  [/\bkickback\b/gi, 'patada trasera'],
  [/\bthruster\b/gi, 'thruster'],
  [/\bclean and press\b/gi, 'cargada y empuje'],
  [/\bsnatch\b/gi, 'arrancada'],
  [/\bstretch\b/gi, 'estiramiento'],
  [/\bextension\b/gi, 'extensión'],
  [/\bflexion\b/gi, 'flexión'],
  [/\braise\b/gi, 'elevación'],
  [/\bpress\b/gi, 'press'],
  [/\bpullover\b/gi, 'pullover'],
  [/\btwist\b/gi, 'rotación'],
  [/\bbridge\b/gi, 'puente'],
  // Modificadores de postura / agarre
  [/\bclose[- ]?grip\b/gi, 'agarre cerrado'],
  [/\bwide[- ]?grip\b/gi, 'agarre amplio'],
  [/\breverse[- ]?grip\b/gi, 'agarre inverso'],
  [/\bunderhand\b/gi, 'agarre supino'],
  [/\boverhand\b/gi, 'agarre prono'],
  [/\bneutral[- ]?grip\b/gi, 'agarre neutro'],
  [/\bone[- ]?arm\b|\bsingle[- ]?arm\b/gi, 'a un brazo'],
  [/\bone[- ]?leg\b|\bsingle[- ]?leg\b/gi, 'a una pierna'],
  [/\balternating\b|\balternate\b/gi, 'alterno'],
  [/\bseated\b/gi, 'sentado'],
  [/\bstanding\b/gi, 'de pie'],
  [/\blying\b/gi, 'tumbado'],
  [/\bkneeling\b/gi, 'de rodillas'],
  [/\bhanging\b/gi, 'colgado'],
  [/\bincline\b/gi, 'inclinado'],
  [/\bdecline\b/gi, 'declinado'],
  [/\breverse\b/gi, 'inverso'],
  [/\blateral\b/gi, 'lateral'],
  [/\bside\b/gi, 'lateral'],
  [/\bfront\b/gi, 'frontal'],
  [/\brear\b/gi, 'posterior'],
  [/\bbehind neck\b/gi, 'tras nuca'],
  [/\boverhead\b/gi, 'sobre la cabeza'],
  [/\bon floor\b/gi, 'en suelo'],
  [/\bon bench\b/gi, 'en banco'],
  [/\bon stability ball\b/gi, 'en fitball'],
  [/\bwith dumbbells?\b/gi, 'con mancuernas'],
  [/\bwith barbell\b/gi, 'con barra'],
  [/\bwith cable\b/gi, 'en polea'],
  [/\bwith band\b/gi, 'con banda'],
  [/\bagainst wall\b/gi, 'contra la pared'],
  [/\bdegrees?\b/gi, '°'],
  [/\bwith\b/gi, 'con'],
  [/\bon\b/gi, 'en'],
  [/\bchest\b/gi, 'pecho'],
  [/\bback\b/gi, 'espalda'],
  [/\bshoulders?\b/gi, 'hombros'],
  [/\bneck\b/gi, 'cuello'],
  [/\bforearm\b/gi, 'antebrazo'],
  [/\bwrist\b/gi, 'muñeca'],
  [/\bthighs?\b/gi, 'muslos'],
  [/\bcalves\b/gi, 'gemelos'],
  [/\bglutes?\b/gi, 'glúteos'],
  [/\babs\b/gi, 'abdomen'],
  [/\bobliques?\b/gi, 'oblicuos'],
];

export function translateExerciseNameToSpanish(englishName: string): string {
  const cleaned = englishName
    .replace(/в°/g, '°')
    .replace(/Â°/g, '°')
    .trim()
    .replace(/\s+/g, ' ');
  const exact = EXACT_EXERCISE_NAME_ES[cleaned.toLowerCase()];
  if (exact) return exact;

  let working = cleaned;
  let equipmentSuffix = '';

  for (const [regex, suffix] of EQUIPMENT_PREFIXES) {
    if (regex.test(working)) {
      working = working.replace(regex, '').trim();
      equipmentSuffix = suffix;
      break;
    }
  }

  for (const [pattern, replacement] of PHRASE_REPLACEMENTS) {
    working = working.replace(pattern, replacement);
  }

  working = working.replace(/\s+/g, ' ').trim();
  const combined =
    equipmentSuffix && !working.toLowerCase().includes(equipmentSuffix.toLowerCase())
      ? `${working} ${equipmentSuffix}`
      : working;

  if (!combined) return cleaned;
  return combined.charAt(0).toUpperCase() + combined.slice(1);
}

export function buildSpanishInstructions(params: {
  nameEs: string;
  bodyPartEs: string;
  targetMuscleEs: string;
  equipmentEs: string;
  isCompound: boolean;
}): string[] {
  const equipmentPhrase =
    params.equipmentEs.toLowerCase() === 'peso corporal'
      ? 'utilizando tu propio peso corporal'
      : `ajustando correctamente tu ${params.equipmentEs.toLowerCase()}`;

  return [
    `Colócate en posición estable ${equipmentPhrase}, activa el abdomen y alinea columna y articulaciones antes de iniciar ${params.nameEs}.`,
    params.isCompound
      ? `Ejecuta el recorrido principal de forma firme y controlada, dirigiendo el esfuerzo hacia ${params.targetMuscleEs.toLowerCase()} (${params.bodyPartEs.toLowerCase()}) sin perder la postura.`
      : `Realiza el movimiento de forma aislada y controlada concentrando la contracción en ${params.targetMuscleEs.toLowerCase()} sin ayudarte con balanceos del torso.`,
    'Controla la fase de retorno (2 a 3 segundos), exhala durante el esfuerzo máximo e inhala al regresar a la posición inicial.',
  ];
}
