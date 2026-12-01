/**
 * Catálogos de Rutinas, Ejercicios, Dietas y Calentamientos
 * Diferenciados según recomendaciones de la OMS por Género y Objetivo Deportivo.
 */

import { FitnessGoal, Gender, MealRecipe } from '@/types/auth';

export interface OmsExercise {
  id: string;
  code: string;
  title: string;
  targetMuscle: string;
  sets: number;
  reps: string;
  restSeconds: number;
  instructions: string;
  image: string;
  isSuperset?: boolean;
  supersetNote?: string;
  completed: boolean;
}

export interface WarmupStepDetail {
  id: string;
  title: string;
  duration: string;
  targetArea: string;
  instructions: string;
  tips: string;
  image: string;
  done: boolean;
}

/**
 * 1. PASOS DE CALENTAMIENTO GUIADOS E INTERACTIVOS
 */
export const OMS_WARMUP_STEPS: WarmupStepDetail[] = [
  {
    id: 'w1',
    title: 'Movilidad articular de hombros y cuello',
    duration: '60 segundos',
    targetArea: 'Manguito rotador y cervicales',
    instructions:
      'Realiza círculos amplios y suaves con los hombros hacia adelante por 30 segundos y luego hacia atrás. Finaliza con inclinaciones laterales lentas del cuello sin forzar la extensión.',
    tips: 'Mantén la espalda recta y no eleves los hombros hacia las orejas durante las rotaciones.',
    image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?q=80&w=400&auto=format&fit=crop',
    done: false,
  },
  {
    id: 'w2',
    title: 'Rotaciones de tronco y activación de cadera',
    duration: '60 segundos',
    targetArea: 'Columna torácica y flexores de cadera',
    instructions:
      'De pie con pies al ancho de hombros, gira el torso suavemente de lado a lado manteniendo la pelvis fija. Luego realiza círculos amplios de cadera en ambas direcciones.',
    tips: 'Acompaña el giro con la mirada y activa suavemente el abdomen para proteger la zona lumbar.',
    image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=400&auto=format&fit=crop',
    done: false,
  },
  {
    id: 'w3',
    title: 'Sentadillas dinámicas con peso corporal',
    duration: '60 segundos',
    targetArea: 'Cuádriceps, glúteos y rodillas',
    instructions:
      'Desciende de forma fluida flexionando rodillas y caderas hasta los 90°. Haz una pausa de 1 segundo abajo y asciende empujando con los talones.',
    tips: 'Asegúrate de que las rodillas no se desvíen hacia adentro y mantén el pecho erguido.',
    image: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
    done: false,
  },
  {
    id: 'w4',
    title: 'Flexiones escapulares y aperturas pectorales',
    duration: '60 segundos',
    targetArea: 'Pectoral, deltoides y serratos',
    instructions:
      'En posición de plancha o apoyado en pared, junta y separa las escápulas sin flexionar los codos. Luego abre los brazos en cruz inhalando profundo.',
    tips: 'El movimiento nace exclusivamente del deslizamiento de las escápulas sobre la caja torácica.',
    image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=400&auto=format&fit=crop',
    done: false,
  },
  {
    id: 'w5',
    title: 'Jumping Jacks suaves y activación de core',
    duration: '60 segundos',
    targetArea: 'Acondicionamiento cardiopulmonar',
    instructions:
      'Salta abriendo piernas y brazos simultáneamente a un ritmo cómodo y continuo. Amortigua el aterrizaje cayendo suavemente sobre la punta de los pies.',
    tips: 'Excelente para elevar la temperatura central y lubricar todas las articulaciones antes del peso.',
    image: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=400&auto=format&fit=crop',
    done: false,
  },
];

/**
 * 2. CATÁLOGO DE RUTINAS SEGÚN GÉNERO Y OBJETIVO OMS
 */
export function getOmsRoutineExercises(gender: Gender, goal: FitnessGoal): OmsExercise[] {
  // Ajustes de volumen, series y repeticiones según evidencia biomecánica y objetivo
  if (goal === 'Aumentar masa') {
    if (gender === 'Mujer') {
      return [
        {
          id: 'ex-om-1',
          code: '01 / PIERNA · HIPERTROFIA',
          title: 'Hip Thrust con barra y pausa isométrica',
          targetMuscle: 'Glúteo mayor e isquiotibiales',
          sets: 4,
          reps: '10 - 12 reps',
          restSeconds: 75,
          instructions: 'Apoya la espalda alta en el banco. Eleva la cadera empujando con los talones y aprieta 2 segundos en la cúspide.',
          image: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
          completed: false,
        },
        {
          id: 'ex-om-2',
          code: '02 / ESPALDA · POSTURA',
          title: 'Jalón al pecho agarre neutro',
          targetMuscle: 'Dorsal ancho y trapecio inferior',
          sets: 4,
          reps: '10 - 12 reps',
          restSeconds: 60,
          instructions: 'Tira del agarre hacia la parte alta del pecho retrayendo escápulas sin balancear el torso.',
          image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=400&auto=format&fit=crop',
          completed: false,
        },
        {
          id: 'ex-om-3',
          code: '03 / SUPERSET · PIERNAS',
          title: 'Sentadilla Goblet + Zancadas dinámicas',
          targetMuscle: 'Cuádriceps, glúteos y aductores',
          sets: 3,
          reps: '12 reps + 10 reps por pierna',
          restSeconds: 75,
          instructions: 'Ejecuta la sentadilla goblet con mancuerna al pecho y pasa inmediatamente a las zancadas alternas sin descanso.',
          image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=400&auto=format&fit=crop',
          isSuperset: true,
          supersetNote: 'Superset: Sentadilla Goblet continuo con Zancadas',
          completed: false,
        },
        {
          id: 'ex-om-4',
          code: '04 / HOMBROS · MODELADO',
          title: 'Elevaciones laterales con mancuernas en polea',
          targetMuscle: 'Deltoides lateral',
          sets: 3,
          reps: '12 - 15 reps',
          restSeconds: 45,
          instructions: 'Eleva los brazos hasta la altura de los hombros con ligera rotación interna controlada.',
          image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=400&auto=format&fit=crop',
          completed: false,
        },
        {
          id: 'ex-om-5',
          code: '05 / CORE · ESTABILIDAD',
          title: 'Plancha lateral con elevación de pierna',
          targetMuscle: 'Oblicuos y glúteo medio',
          sets: 3,
          reps: '40 segundos por lado',
          restSeconds: 45,
          instructions: 'Mantén el cuerpo en línea recta apoyado en el antebrazo y eleva la pierna superior con control.',
          image: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=400&auto=format&fit=crop',
          completed: false,
        },
      ];
    } else {
      // Hombre u Otro: Énfasis hipertrofia tren superior / empuje
      return [
        {
          id: 'ex-om-1',
          code: '01 / PECHO · MASA',
          title: 'Press de banca plano con barra olímpica',
          targetMuscle: 'Pectoral mayor y tríceps',
          sets: 4,
          reps: '8 - 10 reps',
          restSeconds: 90,
          instructions: 'Baja la barra de forma controlada al pecho medio y empuja explosivo con retracción escapular activa.',
          image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=400&auto=format&fit=crop',
          completed: false,
        },
        {
          id: 'ex-om-2',
          code: '02 / ESPALDA · DENSIDAD',
          title: 'Remo con barra inclinada a 45°',
          targetMuscle: 'Dorsal ancho, romboides y trapecio',
          sets: 4,
          reps: '8 - 10 reps',
          restSeconds: 75,
          instructions: 'Espalda recta a 45°. Tira de la barra hacia el ombligo concentrando el tirón con los codos.',
          image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=400&auto=format&fit=crop',
          completed: false,
        },
        {
          id: 'ex-om-3',
          code: '03 / SUPERSET · BRAZOS',
          title: 'Curl con barra Z + Extensiones de tríceps en polea',
          targetMuscle: 'Bíceps y tríceps braquial',
          sets: 3,
          reps: '10 reps + 12 reps',
          restSeconds: 60,
          instructions: 'Haz el curl de bíceps con recorrido completo y pasa de inmediato a la polea de tríceps sin reposo.',
          image: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=400&auto=format&fit=crop',
          isSuperset: true,
          supersetNote: 'Superset de antagonistas: Bíceps seguido de Tríceps',
          completed: false,
        },
        {
          id: 'ex-om-4',
          code: '04 / HOMBROS · VOLUMEN',
          title: 'Press militar sentado con mancuernas pesadas',
          targetMuscle: 'Deltoides anterior y tríceps',
          sets: 4,
          reps: '8 - 10 reps',
          restSeconds: 75,
          instructions: 'Espalda firme en respaldo vertical. Empuja las mancuernas verticalmente convergiendo arriba.',
          image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=400&auto=format&fit=crop',
          completed: false,
        },
        {
          id: 'ex-om-5',
          code: '05 / PIERNAS · BASE',
          title: 'Prensa de piernas a 45° con pies medios',
          targetMuscle: 'Cuádriceps y femoral',
          sets: 4,
          reps: '10 - 12 reps',
          restSeconds: 75,
          instructions: 'Desciende hasta los 90° en rodillas y empuja con fuerza sin bloquear las articulaciones al final.',
          image: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
          completed: false,
        },
      ];
    }
  } else if (goal === 'Adelgazar') {
    // Definición, densidad y quema calórica con tiempos de descanso cortos
    return [
      {
        id: 'ex-ad-1',
        code: '01 / METABÓLICO · COMPUESTO',
        title: 'Sentadillas con salto y peso corporal',
        targetMuscle: 'Piernas y sistema cardiovascular',
        sets: 4,
        reps: '15 reps',
        restSeconds: 45,
        instructions: 'Realiza una sentadilla profunda y despega en un salto vertical continuo absorbiendo el impacto suavemente.',
        image: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
        completed: false,
      },
      {
        id: 'ex-ad-2',
        code: '02 / TREN SUPERIOR · RESISTENCIA',
        title: 'Flexiones de pecho con elevación escapular',
        targetMuscle: 'Pectoral, tríceps y core',
        sets: 4,
        reps: '12 - 15 reps',
        restSeconds: 45,
        instructions: 'Cuerpo firme como tabla. Baja tocando el suelo con el pecho y sube con máxima tensión abdominal.',
        image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=400&auto=format&fit=crop',
        completed: false,
      },
      {
        id: 'ex-ad-3',
        code: '03 / SUPERSET · DEFINICIÓN',
        title: 'Remo invertido en TRX + Mountain Climbers',
        targetMuscle: 'Espalda y abdomen dinámico',
        sets: 3,
        reps: '12 reps + 30 segundos',
        restSeconds: 45,
        instructions: 'Tira del cuerpo hacia las agarraderas y pasa enseguida al suelo a pedalear en posición de plancha.',
        image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=400&auto=format&fit=crop',
        isSuperset: true,
        supersetNote: 'Superset de acondicionamiento continuo',
        completed: false,
      },
      {
        id: 'ex-ad-4',
        code: '04 / CADENA POSTERIOR',
        title: 'Kettlebell Swing dinámico',
        targetMuscle: 'Glúteos, isquios y lumbar',
        sets: 4,
        reps: '20 reps',
        restSeconds: 40,
        instructions: 'Flexión de cadera explosiva sin doblar la columna. La fuerza la generan los glúteos al empujar.',
        image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=400&auto=format&fit=crop',
        completed: false,
      },
      {
        id: 'ex-ad-5',
        code: '05 / CORE · DEFINICIÓN',
        title: 'Hollow Body Hold isométrico',
        targetMuscle: 'Recto abdominal y transverso',
        sets: 3,
        reps: '45 segundos',
        restSeconds: 30,
        instructions: 'Espalda baja pegada al piso con brazos y piernas despegados en forma de banana hueca.',
        image: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=400&auto=format&fit=crop',
        completed: false,
      },
    ];
  } else {
    // Ganar fuerza: Levantamientos pesados, series de 5 reps, descansos largos
    return [
      {
        id: 'ex-fz-1',
        code: '01 / FUERZA MÁXIMA',
        title: 'Sentadilla trasera con barra pesada',
        targetMuscle: 'Fuerza global del tren inferior',
        sets: 5,
        reps: '5 reps',
        restSeconds: 120,
        instructions: 'Toma aire profundamente antes de descender. Baja pasando el paralelo y empuja con fuerza máxima.',
        image: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
        completed: false,
      },
      {
        id: 'ex-fz-2',
        code: '02 / FUERZA EMPUJE',
        title: 'Press militar de pie con barra olímpica',
        targetMuscle: 'Deltoides, trapecio y core estabilizador',
        sets: 5,
        reps: '5 reps',
        restSeconds: 120,
        instructions: 'De pie con glúteos apretados. Empuja la barra verticalmente bloqueando la cabeza hacia adelante arriba.',
        image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=400&auto=format&fit=crop',
        completed: false,
      },
      {
        id: 'ex-fz-3',
        code: '03 / POTENCIA TIRÓN',
        title: 'Peso muerto convencional con barra',
        targetMuscle: 'Cadena posterior total y antebrazos',
        sets: 4,
        reps: '5 reps',
        restSeconds: 120,
        instructions: 'Barra pegada a las espinillas. Empuja el piso con los pies manteniendo la columna completamente neutra.',
        image: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=400&auto=format&fit=crop',
        completed: false,
      },
      {
        id: 'ex-fz-4',
        code: '04 / ACCESORIO PESADO',
        title: 'Fondos en paralelas lastrados',
        targetMuscle: 'Pectoral inferior y tríceps',
        sets: 4,
        reps: '6 - 8 reps',
        restSeconds: 90,
        instructions: 'Inclina el torso ligeramente hacia adelante y desciende hasta que los codos formen 90°.',
        image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=400&auto=format&fit=crop',
        completed: false,
      },
      {
        id: 'ex-fz-5',
        code: '05 / ESTABILIZACIÓN LUMBAR',
        title: 'Paseo del granjero con mancuernas pesadas',
        targetMuscle: 'Agarre, antebrazos y core',
        sets: 4,
        reps: '40 metros',
        restSeconds: 75,
        instructions: 'Camina erguido a pasos cortos y firmes sosteniendo dos mancuernas de alto peso a los costados.',
        image: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=400&auto=format&fit=crop',
        completed: false,
      },
    ];
  }
}

/**
 * 3. PROPUESTAS DE DESAYUNO Y DIETA SEGÚN RECOMENDACIONES DE LA OMS
 */
export function getOmsMealRecipes(gender: Gender, goal: FitnessGoal): Record<string, MealRecipe> {
  if (goal === 'Aumentar masa') {
    return {
      desayuno: {
        id: 'desayuno',
        title: 'Desayuno Anabólico Integral OMS',
        subtitle: 'Bowl de avena proteica, crema de cacahuate, plátano y frutos rojos',
        time: '08:30',
        calories: 590,
        protein: 36,
        carbs: 68,
        fat: 18,
        image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=600&auto=format&fit=crop',
        ingredients: [
          '80 g de copos de avena integral cocidos con leche vegetal',
          '1 cucharada generosa de crema de cacahuate 100% pura',
          '1 plátano maduro en rodajas y 50g de arándanos frescos',
          '1 scoop (25g) de proteína o 3 claras de huevo pasteurizadas',
          'Semillas de chía y canela al gusto',
        ],
        steps: [
          'Cocina la avena con la leche a fuego suave hasta obtener una textura cremosa.',
          'Retira del fuego e incorpora la proteína o claras batiendo con energía.',
          'Decora con las rodajas de plátano, arándanos y la crema de cacahuate.',
          'Espolvorea semillas de chía y canela.',
        ],
        category: 'desayuno',
      },
      almuerzo: {
        id: 'almuerzo',
        title: 'Almuerzo Hipertrófico Balanceado',
        subtitle: 'Filete de pechuga marinada con arroz jazmín, aguacate y verduras',
        time: '14:00',
        calories: 740,
        protein: 56,
        carbs: 76,
        fat: 20,
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=600&auto=format&fit=crop',
        ingredients: [
          '200 g de pechuga de pollo a la plancha',
          '1 taza y media de arroz jazmín o quinoa tibia',
          '1/2 aguacate maduro en rebanadas',
          'Mix de brócoli, calabacitas y zanahoria al vapor',
          'Aceite de oliva virgen extra y sal marina',
        ],
        steps: [
          'Sella el pollo en sartén antiadherente con especias.',
          'Sirve en un plato hondo con la base de arroz y vegetales al vapor.',
          'Corona con el aguacate y un hilo de aceite de oliva.',
        ],
        category: 'almuerzo',
      },
      cena: {
        id: 'cena',
        title: 'Cena de Recuperación Muscular',
        subtitle: 'Salmón a la plancha con puré de camote y espárragos grillados',
        time: '20:30',
        calories: 580,
        protein: 44,
        carbs: 38,
        fat: 24,
        image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=600&auto=format&fit=crop',
        ingredients: [
          '180 g de lomo de salmón fresco',
          '1 camote mediano cocido y triturado',
          'Manojo de espárragos trigueros al grill',
          'Nueces troceadas y limón',
        ],
        steps: [
          'Dora el salmón a fuego medio 3 minutos por lado.',
          'Saltea los espárragos con gotas de limón y sal marina.',
          'Sirve junto al puré de camote caliente y decora con nueces.',
        ],
        category: 'cena',
      },
    };
  } else if (goal === 'Adelgazar') {
    return {
      desayuno: {
        id: 'desayuno',
        title: 'Desayuno Ligero & Saciedad OMS',
        subtitle: 'Tostada de masa madre con aguacate, huevo pochado y espinacas baby',
        time: '08:30',
        calories: 390,
        protein: 24,
        carbs: 34,
        fat: 14,
        image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=600&auto=format&fit=crop',
        ingredients: [
          '1 rebanada grande de pan 100% integral de masa madre',
          '1/4 de aguacate triturado con zumo de limón',
          '2 huevos de campo pochados',
          'Puñado de espinacas baby y tomates cherry',
          'Té verde o café solo sin azúcar añadida',
        ],
        steps: [
          'Tuesta el pan integral hasta que quede crocante.',
          'Unta el aguacate sazonado con pimienta negra.',
          'Coloca los huevos pochados y acompaña con la ensaladilla fresca.',
        ],
        category: 'desayuno',
      },
      almuerzo: {
        id: 'almuerzo',
        title: 'Almuerzo Metabólico & Fibra',
        subtitle: 'Bowl de pollo grillado con abundante ensalada verde, pepino y quinoa',
        time: '14:00',
        calories: 490,
        protein: 46,
        carbs: 38,
        fat: 12,
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=600&auto=format&fit=crop',
        ingredients: [
          '160 g de filete de pollo a las hierbas finas',
          '1/2 taza de quinoa cocida',
          'Hojas verdes, pepino crujiente, rábanos y pimientos',
          'Vinagreta de sidra de manzana y aceite de oliva virgen',
        ],
        steps: [
          'Cocina el pollo hasta que dore por ambos lados.',
          'Monta el tazón verde con vegetales abundantes ricos en agua y fibra.',
          'Agrega la quinoa templada y aliña suavemente.',
        ],
        category: 'almuerzo',
      },
      cena: {
        id: 'cena',
        title: 'Cena Ligera de Quema Nocturna',
        subtitle: 'Filete de pescado blanco al horno con verduras asadas',
        time: '20:30',
        calories: 360,
        protein: 38,
        carbs: 18,
        fat: 10,
        image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=600&auto=format&fit=crop',
        ingredients: [
          '180 g de filete de pescado blanco (tilapia o merluza)',
          'Calabacín, champiñones y pimientos asados al romero',
          '1 cucharadita de aceite de oliva',
        ],
        steps: [
          'Hornea el pescado a 180°C durante 12-15 minutos.',
          'Asa los vegetales en sartén hasta que queden tiernos y crujientes.',
          'Sirve con hierbas frescas y zumo de limón.',
        ],
        category: 'cena',
      },
    };
  } else {
    // Ganar fuerza: carbohidratos sostenidos y densidad proteica
    return {
      desayuno: {
        id: 'desayuno',
        title: 'Desayuno de Potencia & Fuerza OMS',
        subtitle: 'Omelette de 3 huevos con espinacas, queso panela y tostadas de centeno',
        time: '08:30',
        calories: 520,
        protein: 34,
        carbs: 46,
        fat: 20,
        image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=600&auto=format&fit=crop',
        ingredients: [
          '3 huevos enteros batidos con sal y pimienta',
          '50 g de queso panela o cottage bajo en grasa',
          '2 tostadas integrales de centeno',
          'Puñado de espinacas salteadas',
          '1 tazón de papaya o frutos del bosque',
        ],
        steps: [
          'Vierte los huevos en la sartén y agrega las espinacas y el queso.',
          'Dobla en media luna y dora suavemente por ambos lados.',
          'Acompaña con las tostadas de centeno y la fruta fresca.',
        ],
        category: 'desayuno',
      },
      almuerzo: {
        id: 'almuerzo',
        title: 'Almuerzo de Carga Muscular',
        subtitle: 'Carne magra de res con pasta integral, salsa natural y parmesano',
        time: '14:00',
        calories: 680,
        protein: 52,
        carbs: 70,
        fat: 18,
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=600&auto=format&fit=crop',
        ingredients: [
          '180 g de ternera magra picada o en medallón',
          '100 g de pasta integral cocida al dente',
          'Salsa casera de tomate y albahaca sin azúcares',
          '1 cucharada de queso parmesano rallado',
        ],
        steps: [
          'Cocina la carne magra a fuego vivo con especias.',
          'Mezcla con la pasta y salsa tibia.',
          'Sirve espolvoreando el parmesano.',
        ],
        category: 'almuerzo',
      },
      cena: {
        id: 'cena',
        title: 'Cena Reparadora del Tejido',
        subtitle: 'Pechuga de pavo con arroz integral y verduras verdes salteadas',
        time: '20:30',
        calories: 490,
        protein: 42,
        carbs: 45,
        fat: 12,
        image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=600&auto=format&fit=crop',
        ingredients: [
          '170 g de pechuga de pavo',
          '1 taza de arroz integral',
          'Espárragos y judías verdes salteadas con ajo',
        ],
        steps: [
          'Dora la pechuga de pavo en sartén.',
          'Sirve junto al arroz integral caliente y las verduras salteadas.',
        ],
        category: 'cena',
      },
    };
  }
}
