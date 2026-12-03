-- ============================================================================
-- Migración 05: Datos Iniciales de Catálogo (Aforo, Ejercicios OMS y Comidas)
-- Archivo: supabase/migrations/20261130000005_05_initial_data.sql
-- ============================================================================
-- NOTA: Todos los registros aquí insertados cumplen exactamente el esquema de
-- 01_schema.sql y las restricciones CHECK de 02_constraints_indexes.sql, y usan
-- inserción idempotente para preservar cualquier dato existente en producción.

-- ----------------------------------------------------------------------------
-- 1. Configuración inicial de aforo y horario del gimnasio (fila singleton id=1)
-- ----------------------------------------------------------------------------
INSERT INTO public.gym_capacity_settings (
    id,
    max_capacity,
    current_occupancy_estimate,
    opening_hours
) VALUES (
    1,
    120,
    42,
    'Lun - Vie: 05:30 AM - 10:30 PM | Sáb - Dom: 07:00 AM - 06:00 PM'
)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Catálogo base de ejercicios del sistema (is_system = TRUE)
-- ----------------------------------------------------------------------------
INSERT INTO public.exercises (
    created_by,
    code,
    title,
    target_muscle,
    sets,
    reps,
    rest_seconds,
    instructions,
    image_url,
    is_superset,
    superset_note,
    category_gender,
    category_goal,
    is_system
)
SELECT
    NULL,
    v.code,
    v.title,
    v.target_muscle,
    v.sets,
    v.reps,
    v.rest_seconds,
    v.instructions,
    v.image_url,
    v.is_superset,
    v.superset_note,
    v.category_gender,
    v.category_goal,
    TRUE
FROM (
    VALUES
        -- === AUMENTAR MASA · MUJER ===
        (
            '01 / GLÚTEO · BASE',
            'Hip Thrust con barra olímpica y pausa',
            'Glúteo mayor e isquiosurales',
            4,
            '10 - 12 reps',
            90,
            'Apoya la parte baja de los omóplatos en el banco, eleva la cadera con retroversión pélvica y sostén 1 segundo arriba.',
            'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Mujer',
            'Aumentar masa'
        ),
        (
            '02 / FEMORAL · CADENA POSTERIOR',
            'Peso muerto rumano con mancuernas',
            'Isquiosurales y glúteos',
            4,
            '10 - 12 reps',
            75,
            'Desliza las mancuernas pegadas a los muslos flexionando la cadera hacia atrás con columna neutra.',
            'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Mujer',
            'Aumentar masa'
        ),
        (
            '03 / SUPERSET · CUÁDRICEPS Y GLÚTEO',
            'Sentadilla búlgara + Abducción en polea baja',
            'Cuádriceps, glúteo medio y mayor',
            3,
            '10 reps c/pierna + 15 reps',
            60,
            'Completa las zancadas con el pie trasero elevado y pasa de inmediato a abducción lateral controlada.',
            'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=400&auto=format&fit=crop',
            TRUE,
            'Superset de hipertrofia unilateral para tren inferior',
            'Mujer',
            'Aumentar masa'
        ),
        (
            '04 / ESPALDA ALTA · POSTURA',
            'Jalón al pecho en polea con agarre neutro',
            'Dorsal ancho y romboides',
            3,
            '10 - 12 reps',
            75,
            'Lleva los codos hacia la cintura manteniendo el pecho elevado y evitando balancear el tronco.',
            'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Mujer',
            'Aumentar masa'
        ),
        (
            '05 / CORE · ESTABILIDAD',
            'Plancha lateral con elevación de pierna',
            'Oblicuos, transverso abdominal y glúteo medio',
            3,
            '35 segundos c/lado',
            45,
            'Mantén el cuerpo en línea recta apoyado en el antebrazo y eleva la pierna superior con control.',
            'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Mujer',
            'Aumentar masa'
        ),

        -- === AUMENTAR MASA · HOMBRE ===
        (
            '01 / PECHO · MASA',
            'Press de banca plano con barra olímpica',
            'Pectoral mayor y tríceps',
            4,
            '8 - 10 reps',
            90,
            'Baja la barra de forma controlada al pecho medio y empuja explosivo con retracción escapular activa.',
            'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Hombre',
            'Aumentar masa'
        ),
        (
            '02 / ESPALDA · DENSIDAD',
            'Remo con barra inclinada a 45°',
            'Dorsal ancho, romboides y trapecio',
            4,
            '8 - 10 reps',
            75,
            'Espalda recta a 45°. Tira de la barra hacia el ombligo concentrando el tirón con los codos.',
            'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Hombre',
            'Aumentar masa'
        ),
        (
            '03 / SUPERSET · BRAZOS',
            'Curl con barra Z + Extensiones de tríceps en polea',
            'Bíceps y tríceps braquial',
            3,
            '10 reps + 12 reps',
            60,
            'Haz el curl de bíceps con recorrido completo y pasa de inmediato a la polea de tríceps sin reposo.',
            'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=400&auto=format&fit=crop',
            TRUE,
            'Superset de antagonistas: Bíceps seguido de Tríceps',
            'Hombre',
            'Aumentar masa'
        ),
        (
            '04 / HOMBROS · VOLUMEN',
            'Press militar sentado con mancuernas pesadas',
            'Deltoides anterior y tríceps',
            4,
            '8 - 10 reps',
            75,
            'Espalda firme en respaldo vertical. Empuja las mancuernas verticalmente convergiendo arriba.',
            'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Hombre',
            'Aumentar masa'
        ),
        (
            '05 / PIERNAS · BASE',
            'Prensa de piernas a 45° con pies medios',
            'Cuádriceps y femoral',
            4,
            '10 - 12 reps',
            75,
            'Desciende hasta los 90° en rodillas y empuja con fuerza sin bloquear las articulaciones al final.',
            'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Hombre',
            'Aumentar masa'
        ),

        -- === AUMENTAR MASA · OTRO ===
        (
            '01 / FULL BODY · EMPUJE',
            'Press inclinado con mancuernas a 30°',
            'Pectoral superior, deltoides anterior y tríceps',
            4,
            '8 - 10 reps',
            90,
            'Controla la fase excéntrica en 3 segundos llevando las mancuernas cerca del pecho superior.',
            'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Otro',
            'Aumentar masa'
        ),
        (
            '02 / TREN INFERIOR · MASA',
            'Sentadilla Goblet profunda con mancuerna',
            'Cuádriceps, glúteos y estabilizadores del core',
            4,
            '10 - 12 reps',
            75,
            'Sostén la mancuerna pegada al pecho, desciende con el torso erguido y empuja desde talones.',
            'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Otro',
            'Aumentar masa'
        ),
        (
            '03 / ESPALDA · TIRÓN',
            'Remo sentado en polea baja con agarre V',
            'Dorsal ancho, romboides y bíceps',
            4,
            '10 reps',
            75,
            'Pecho abierto y columna estable. Tira el agarre hacia el abdomen juntando las escápulas.',
            'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Otro',
            'Aumentar masa'
        ),
        (
            '04 / SUPERSET · HOMBRO Y BRAZO',
            'Elevaciones laterales + Face Pull en polea alta',
            'Deltoides lateral, posterior y manguito rotador',
            3,
            '12 reps + 15 reps',
            60,
            'Controla la subida lateral sin impulso y encadena de inmediato el tirón hacia la frente.',
            'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=400&auto=format&fit=crop',
            TRUE,
            'Superset postural para simetría escapular y deltoides',
            'Otro',
            'Aumentar masa'
        ),
        (
            '05 / CORE · HIPERTROFIA',
            'Elevación de piernas colgado o en paralelas',
            'Recto abdominal y flexores de cadera',
            3,
            '12 - 15 reps',
            60,
            'Evita el balanceo elevando la pelvis hacia el pecho de manera controlada.',
            'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Otro',
            'Aumentar masa'
        ),

        -- === ADELGAZAR · TODOS ===
        (
            '01 / METABÓLICO · COMPUESTO',
            'Sentadillas con salto y peso corporal',
            'Piernas y sistema cardiovascular',
            4,
            '15 reps',
            45,
            'Realiza una sentadilla profunda y despega en un salto vertical continuo absorbiendo el impacto suavemente.',
            'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Todos',
            'Adelgazar'
        ),
        (
            '02 / TREN SUPERIOR · RESISTENCIA',
            'Flexiones de pecho con elevación escapular',
            'Pectoral, tríceps y core',
            4,
            '12 - 15 reps',
            45,
            'Cuerpo firme como tabla. Baja tocando el suelo con el pecho y sube con máxima tensión abdominal.',
            'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Todos',
            'Adelgazar'
        ),
        (
            '03 / SUPERSET · DEFINICIÓN',
            'Remo invertido en TRX + Mountain Climbers',
            'Espalda y abdomen dinámico',
            3,
            '12 reps + 30 segundos',
            45,
            'Tira del cuerpo hacia las agarraderas y pasa enseguida al suelo a pedalear en posición de plancha.',
            'https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=400&auto=format&fit=crop',
            TRUE,
            'Superset de acondicionamiento continuo',
            'Todos',
            'Adelgazar'
        ),
        (
            '04 / CADENA POSTERIOR',
            'Kettlebell Swing dinámico',
            'Glúteos, isquios y lumbar',
            4,
            '20 reps',
            40,
            'Flexión de cadera explosiva sin doblar la columna. La fuerza la generan los glúteos al empujar.',
            'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Todos',
            'Adelgazar'
        ),
        (
            '05 / CORE · DEFINICIÓN',
            'Hollow Body Hold isométrico',
            'Recto abdominal y transverso',
            3,
            '45 segundos',
            30,
            'Espalda baja pegada al piso con brazos y piernas despegados en forma de banana hueca.',
            'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Todos',
            'Adelgazar'
        ),

        -- === GANAR FUERZA · TODOS ===
        (
            '01 / FUERZA MÁXIMA',
            'Sentadilla trasera con barra pesada',
            'Fuerza global del tren inferior',
            5,
            '5 reps',
            120,
            'Toma aire profundamente antes de descender. Baja pasando el paralelo y empuja con fuerza máxima.',
            'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Todos',
            'Ganar fuerza'
        ),
        (
            '02 / FUERZA EMPUJE',
            'Press militar de pie con barra olímpica',
            'Deltoides, trapecio y core estabilizador',
            5,
            '5 reps',
            120,
            'De pie con glúteos apretados. Empuja la barra verticalmente bloqueando la cabeza hacia adelante arriba.',
            'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Todos',
            'Ganar fuerza'
        ),
        (
            '03 / POTENCIA TIRÓN',
            'Peso muerto convencional con barra',
            'Cadena posterior total y antebrazos',
            4,
            '5 reps',
            120,
            'Barra pegada a las espinillas. Empuja el piso con los pies manteniendo la columna completamente neutra.',
            'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Todos',
            'Ganar fuerza'
        ),
        (
            '04 / ACCESORIO PESADO',
            'Fondos en paralelas lastrados',
            'Pectoral inferior y tríceps',
            4,
            '6 - 8 reps',
            90,
            'Inclina el torso ligeramente hacia adelante y desciende hasta que los codos formen 90°.',
            'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Todos',
            'Ganar fuerza'
        ),
        (
            '05 / ESTABILIZACIÓN LUMBAR',
            'Paseo del granjero con mancuernas pesadas',
            'Agarre, antebrazos y core',
            4,
            '40 metros',
            75,
            'Camina erguido a pasos cortos y firmes sosteniendo dos mancuernas de alto peso a los costados.',
            'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=400&auto=format&fit=crop',
            FALSE,
            NULL,
            'Todos',
            'Ganar fuerza'
        )
) AS v(
    code,
    title,
    target_muscle,
    sets,
    reps,
    rest_seconds,
    instructions,
    image_url,
    is_superset,
    superset_note,
    category_gender,
    category_goal
)
WHERE NOT EXISTS (
    SELECT 1
    FROM public.exercises e
    WHERE e.is_system = TRUE
      AND e.title = v.title
      AND e.category_gender = v.category_gender
      AND e.category_goal = v.category_goal
);

-- ----------------------------------------------------------------------------
-- 3. Catálogo base de comidas saludables OMS (is_custom = FALSE)
-- ----------------------------------------------------------------------------
INSERT INTO public.meals (
    created_by,
    title,
    subtitle,
    meal_time,
    meal_category,
    calories,
    protein_grams,
    carbs_grams,
    fat_grams,
    image_url,
    ingredients,
    instructions,
    is_custom,
    category_goal
)
SELECT
    NULL,
    m.title,
    m.subtitle,
    m.meal_time,
    m.meal_category,
    m.calories,
    m.protein_grams,
    m.carbs_grams,
    m.fat_grams,
    m.image_url,
    m.ingredients,
    m.instructions,
    FALSE,
    m.category_goal
FROM (
    VALUES
        -- === AUMENTAR MASA ===
        (
            'Porridge proteico de avena, plátano y crema de maní',
            'Desayuno anabólico de liberación sostenida',
            '07:30 AM',
            'desayuno',
            560,
            34,
            72,
            15,
            'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?q=80&w=400&auto=format&fit=crop',
            ARRAY['80g de hojuelas de avena integral', '250ml de leche descremada o bebida vegetal', '1 scoop de proteína whey vainilla', '1 plátano maduro en rodajas', '15g de crema de maní natural sin azúcar'],
            ARRAY['Cocina la avena a fuego medio con la leche durante 5 minutos removiendo.', 'Retira del fuego y mezcla suavemente el scoop de proteína hasta homogeneizar.', 'Sirve caliente coronando con plátano, canela y crema de maní.'],
            'Aumentar masa'
        ),
        (
            'Pechuga de pollo a la plancha con arroz basmati y aguacate',
            'Almuerzo alto en proteína y carbohidrato limpio',
            '01:30 PM',
            'almuerzo',
            690,
            52,
            78,
            18,
            'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop',
            ARRAY['200g de pechuga de pollo limpia', '220g de arroz basmati cocido', '1/2 aguacate fresco laminado', '120g de brócoli al vapor', '1 cucharadita de aceite de oliva extra virgen'],
            ARRAY['Sazona la pechuga con cúrcuma, pimienta y ajo y sella a la plancha 4 minutos por lado.', 'Cuece el arroz basmati y acompaña con brócoli al vapor al dente.', 'Emplata junto al aguacate fresco rociando aceite de oliva al final.'],
            'Aumentar masa'
        ),
        (
            'Salmón sellado con batata asada y espárragos',
            'Cena rica en Omega-3 para recuperación nocturna',
            '08:00 PM',
            'cena',
            610,
            42,
            48,
            26,
            'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=400&auto=format&fit=crop',
            ARRAY['180g de filete de salmón fresco', '200g de batata en cubos', '100g de espárragos verdes', 'Limón fresco, romero y sal marina'],
            ARRAY['Hornea la batata en cubos 20 minutos a 200°C con romero.', 'Sella el salmón en sartén caliente 3 minutos por la piel y 2 minutos por el lado opuesto.', 'Saltea los espárragos en la misma sartén y sirve con jugo de limón.'],
            'Aumentar masa'
        ),

        -- === ADELGAZAR ===
        (
            'Bowl de claras, huevo entero, espinacas y pan Ezequiel',
            'Desayuno saciante bajo en densidad calórica',
            '07:30 AM',
            'desayuno',
            340,
            29,
            24,
            13,
            'https://images.unsplash.com/photo-1525351484163-7529414344d8?q=80&w=400&auto=format&fit=crop',
            ARRAY['4 claras de huevo + 1 huevo entero', '60g de espinaca fresca baby', '1 rebanada de pan integral germinado', '50g de tomate cherry', 'Orégano y pimienta negra'],
            ARRAY['Saltea las espinacas y tomates 2 minutos sin exceso de aceite.', 'Agrega las claras y el huevo batidos y revuelve suavemente.', 'Sirve junto a la tostada integral.'],
            'Adelgazar'
        ),
        (
            'Ensalada proteica de atún fresco, quinoa y vegetales verdes',
            'Almuerzo ligero alto en fibra y aminoácidos',
            '01:30 PM',
            'almuerzo',
            430,
            41,
            34,
            12,
            'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=400&auto=format&fit=crop',
            ARRAY['160g de lomo de atún sellado o al natural', '90g de quinoa cocida fría', 'Mix de hojas verdes, pepino y pimiento rojo', '1 cucharada de aceite de oliva y vinagre balsámico'],
            ARRAY['Cuece y enfría la quinoa previamente.', 'Mezcla los vegetales frescos en un bowl amplio y suma la quinoa.', 'Corona con láminas de atún y adereza justo antes de comer.'],
            'Adelgazar'
        ),
        (
            'Pechuga de pavo a las finas hierbas con calabacín asado',
            'Cena hipocalórica de digestión rápida',
            '08:00 PM',
            'cena',
            350,
            39,
            16,
            12,
            'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=400&auto=format&fit=crop',
            ARRAY['180g de pechuga de pavo magra', '200g de calabacín y berenjena en rodajas', '1 cucharadita de aceite de oliva', 'Tomillo, ajo en polvo y limón'],
            ARRAY['Marina el pavo con hierbas y limón durante 10 minutos.', 'Asa el calabacín y berenjena en plancha antiadherente.', 'Cocina el pavo a la plancha hasta dorar y sirve caliente.'],
            'Adelgazar'
        ),

        -- === GANAR FUERZA ===
        (
            'Tostadas integrales con huevos revueltos, queso cottage y frutos rojos',
            'Desayuno denso en energía para levantamientos pesados',
            '07:30 AM',
            'desayuno',
            520,
            35,
            48,
            20,
            'https://images.unsplash.com/photo-1482049016688-2d3e1b311543?q=80&w=400&auto=format&fit=crop',
            ARRAY['3 huevos enteros camperos', '2 rebanadas de pan masa madre integral', '80g de queso cottage bajo en grasa', '80g de arándanos o frutos rojos'],
            ARRAY['Tuesta el pan de masa madre hasta lograr textura crujiente.', 'Prepara los huevos revueltos a fuego suave.', 'Sirve junto al queso cottage y acompaña con frutos rojos antioxidantes.'],
            'Ganar fuerza'
        ),
        (
            'Bowl de res magra salteada, papa cambray y frijoles negros',
            'Almuerzo rico en hierro, creatina natural y glucógeno',
            '01:30 PM',
            'almuerzo',
            660,
            49,
            66,
            20,
            'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=400&auto=format&fit=crop',
            ARRAY['190g de filete de res magro en tiras', '200g de papa cambray asada', '100g de frijoles negros cocidos', 'Pimiento morrón y cebolla morada'],
            ARRAY['Asa las papas cambray partidas por la mitad con pimentón.', 'Saltea la res a fuego alto con pimiento y cebolla hasta sellar los jugos.', 'Integra en un bowl con los frijoles tibios.'],
            'Ganar fuerza'
        ),
        (
            'Bowl nocturno de yogur griego 0%, nueces y proteína de caseína o whey',
            'Cena de síntesis proteica sostenida durante el descanso',
            '08:00 PM',
            'cena',
            440,
            42,
            26,
            18,
            'https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=400&auto=format&fit=crop',
            ARRAY['220g de yogur griego natural sin azúcar', '1 scoop de proteína sabor chocolate o vainilla', '20g de nueces de castilla troceadas', '1 cucharadita de semillas de chía'],
            ARRAY['Bate el yogur griego con el polvo proteico hasta obtener una crema suave.', 'Decora con nueces y chía para aportar grasas saludables y fibra.'],
            'Ganar fuerza'
        ),

        -- === SNACK UNIVERSAL (TODOS) ===
        (
            'Snack post-entreno de manzana verde, almendras y kéfir',
            'Colación rápida equilibrada OMS',
            '05:00 PM',
            'snack',
            260,
            14,
            26,
            11,
            'https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=400&auto=format&fit=crop',
            ARRAY['1 manzana verde mediana', '20g de almendras crudas sin sal', '200ml de kéfir o yogur líquido natural'],
            ARRAY['Lava y rebana la manzana verde.', 'Combina con el kéfir frío y las almendras tostadas.'],
            'Todos'
        )
) AS m(
    title,
    subtitle,
    meal_time,
    meal_category,
    calories,
    protein_grams,
    carbs_grams,
    fat_grams,
    image_url,
    ingredients,
    instructions,
    category_goal
)
WHERE NOT EXISTS (
    SELECT 1
    FROM public.meals existing
    WHERE existing.is_custom = FALSE
      AND existing.title = m.title
);
