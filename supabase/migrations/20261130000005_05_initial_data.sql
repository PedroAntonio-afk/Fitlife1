-- ============================================================================
-- FITLIFE / MI GIMNASIO PRO - MIGRACIÓN 05: DATOS INICIALES Y CATÁLOGOS DEL SISTEMA
-- ============================================================================
-- Propósito: Cargar los catálogos base recomendados por la OMS para rutinas,
-- ejercicios y recetas de alimentación, así como la configuración inicial de aforo.
-- Todos estos registros pertenecen al sistema (is_system = TRUE, created_by = NULL).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. CONFIGURACIÓN INICIAL DE AFORO DEL GIMNASIO
-- ----------------------------------------------------------------------------
INSERT INTO public.gym_capacity_settings (id, max_capacity, warning_threshold_percent, current_simulated_occupancy)
VALUES (1, 80, 75, 48)
ON CONFLICT (id) DO UPDATE SET
    max_capacity = EXCLUDED.max_capacity,
    warning_threshold_percent = EXCLUDED.warning_threshold_percent;

-- ----------------------------------------------------------------------------
-- 2. HORARIOS DE APERTURA DEL GIMNASIO
-- ----------------------------------------------------------------------------
INSERT INTO public.gym_schedules (day_of_week, day_name, open_time, close_time, is_closed)
VALUES
    (1, 'Lunes', '06:00:00', '23:00:00', FALSE),
    (2, 'Martes', '06:00:00', '23:00:00', FALSE),
    (3, 'Miércoles', '06:00:00', '23:00:00', FALSE),
    (4, 'Jueves', '06:00:00', '23:00:00', FALSE),
    (5, 'Viernes', '06:00:00', '22:00:00', FALSE),
    (6, 'Sábado', '07:00:00', '20:00:00', FALSE),
    (0, 'Domingo', '08:00:00', '16:00:00', FALSE)
ON CONFLICT (day_of_week) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. CATÁLOGO BASE DE EJERCICIOS OMS (HOMBRE / MUJER / OTRO / OBJETIVOS)
-- ----------------------------------------------------------------------------
INSERT INTO public.exercises (
    code, title, details, target_muscle, instructions, rest_seconds,
    image_url, is_system, created_by, target_gender, target_goal
) VALUES
-- HOMBRE / OTRO - GANAR MÚSCULO / FUERZA
(
    'EX-SYS-001',
    'Press de Banca Plano con Barra',
    '4 series | 8-10 reps | 90s descanso',
    'Pectoral mayor, tríceps y deltoides anterior',
    'Acuéstate sobre el banco plano con los pies apoyados en el suelo. Sujeta la barra con agarre ligeramente superior al ancho de hombros. Desciende de forma controlada hasta la línea media del pecho y empuja con potencia sin bloquear bruscamente los codos.',
    90,
    'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Hombre', 'Aumentar masa muscular'
),
(
    'EX-SYS-002',
    'Sentadilla Trasera Profunda',
    '4 series | 8-12 reps | 90s descanso',
    'Cuádriceps, glúteos y core abdominal',
    'Coloca la barra sobre los trapecios. Mantén el pecho erguido y desciende flexionando caderas y rodillas hasta romper el paralelo de 90 grados. Empuja con fuerza distribuyendo el peso en la planta del pie.',
    90,
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Hombre', 'Aumentar masa muscular'
),
(
    'EX-SYS-003',
    'Dominadas con Agarre Prono',
    '4 series | 6-10 reps | 90s descanso',
    'Dorsal ancho, bíceps y trapecios',
    'Cuélgate de la barra con las palmas mirando hacia el frente. Retrae las escápulas y tracciona el cuerpo hasta que la barbilla supere la barra. Desciende con control total de la gravedad.',
    90,
    'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Hombre', 'Ganar fuerza'
),
(
    'EX-SYS-004',
    'Press Militar con Barra de Pie',
    '3 series | 8-10 reps | 75s descanso',
    'Deltoides lateral/anterior y tríceps',
    'De pie con el abdomen tenso, empuja la barra verticalmente desde la clavícula por encima de la cabeza, pasando la cabeza hacia adelante al bloquear.',
    75,
    'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Hombre', 'Ganar fuerza'
),
(
    'EX-SYS-005',
    'Peso Muerto Convencional',
    '4 series | 6-8 reps | 120s descanso',
    'Cadena posterior, isquiosurales, glúteos y erectores espinales',
    'Posiciona la barra a media distancia del pie. Flexiona la cadera manteniendo la columna neutra. Tracciona empujando el suelo con las piernas hasta extensión completa de cadera.',
    120,
    'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Hombre', 'Ganar fuerza'
),

-- MUJER / OTRO - TONIFICACIÓN, GLÚTEO, CORE Y PÉRDIDA DE GRASA
(
    'EX-SYS-006',
    'Hip Thrust con Barra en Banco',
    '4 series | 10-12 reps | 90s descanso',
    'Glúteo mayor y glúteo medio',
    'Apoya la espalda media en el borde de un banco firme con una almohadilla protectora en la barra. Empuja la cadera hacia el techo apretando glúteos 2 segundos en el punto de máxima contracción.',
    90,
    'https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Mujer', 'Aumentar masa muscular'
),
(
    'EX-SYS-007',
    'Sentadilla Búlgara con Mancuernas',
    '3 series | 10-12 reps por pierna | 60s descanso',
    'Cuádriceps, glúteos y estabilizadores de cadera',
    'Apoya el empeine de una pierna detrás en un banco. Desciende con la pierna delantera controlando que la rodilla se mantenga alineada con el segundo dedo del pie.',
    60,
    'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Mujer', 'Adelgazar'
),
(
    'EX-SYS-008',
    'Jalón al Pecho con Agarre Neutro',
    '3 series | 12 reps | 60s descanso',
    'Dorsales, romboides y bíceps',
    'Sentada en polea con las rodillas fijas bajo los rodillos. Tira de la barra hacia la parte superior del pecho activando la musculatura de la espalda y evitando balanceos.',
    60,
    'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Mujer', 'Aumentar masa muscular'
),
(
    'EX-SYS-009',
    'Elevaciones Laterales con Mancuernas',
    '3 series | 15 reps | 45s descanso',
    'Deltoides lateral',
    'De pie con ligera inclinación del torso al frente, eleva los brazos hacia los laterales hasta la altura de los hombros, manteniendo una flexión sutil de codos.',
    45,
    'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Mujer', 'Adelgazar'
),
(
    'EX-SYS-010',
    'Plancha Abdominal Activa',
    '3 series | 45s aguantar | 45s descanso',
    'Core profundo, recto abdominal y transverso',
    'Apóyate sobre antebrazos y puntas de pie. Contrae glúteos y abdomen manteniendo una línea recta desde la cabeza hasta los talones sin dejar caer la pelvis.',
    45,
    'https://images.unsplash.com/photo-1566241142559-40e1dab266c6?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Otro', 'Mantenimiento'
);

-- ----------------------------------------------------------------------------
-- 4. CATÁLOGO BASE DE RECETAS Y DIETAS SALUDABLES (OMS)
-- ----------------------------------------------------------------------------
INSERT INTO public.meals (
    title, meal_time, calories, protein_grams, carbs_grams, fats_grams,
    ingredients, instructions, image_url, is_system, created_by, target_gender, target_goal
) VALUES
(
    'Tazón Energético de Avena, Frutos Rojos y Chía',
    'Desayuno',
    420, 24, 52, 12,
    ARRAY['60g avena integral', '250ml leche de almendras o deslactosada', '1 scoop de proteína de suero o vegetal', '80g fresas y arándanos frescos', '1 cda semillas de chía'],
    'Cocinar la avena con la leche a fuego lento por 5 minutos. Retirar del fuego, incorporar el scoop de proteína y decorar con los frutos rojos frescos y las semillas de chía.',
    'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Otro', 'Aumentar masa muscular'
),
(
    'Pechuga de Pollo a la Plancha con Quinoa y Espárragos',
    'Almuerzo',
    580, 48, 45, 14,
    ARRAY['180g pechuga de pollo limpia', '70g quinoa en seco cocida en caldo vegetal', '150g espárragos y calabacín a la parrilla', '1 cda aceite de oliva virgen extra', 'Especias al gusto (ajo, orégano y pimentón)'],
    'Cocinar la quinoa a fuego medio. Dorar los vegetales a la plancha con media cucharada de aceite. Sellar la pechuga de pollo a fuego medio-alto 5 minutos por lado. Servir tibio.',
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Hombre', 'Aumentar masa muscular'
),
(
    'Filete de Salmón al Horno con Camote Asado y Brócoli al Vapor',
    'Cena',
    510, 38, 32, 22,
    ARRAY['160g filete de salmón fresco', '120g camote cortado en cubos al horno', '150g ramilletes de brócoli al vapor', 'Jugo de 1/2 limón', 'Pizca de sal marina y pimienta negra'],
    'Hornear los cubos de camote a 200°C durante 20 minutos. Colocar el salmón junto con el camote y hornear 12 minutos más rociando limón sobre el pescado. Acompañar con brócoli al vapor.',
    'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Otro', 'Mantenimiento'
),
(
    'Ensalada Mediterránea de Lentejas y Aguacate',
    'Almuerzo',
    440, 22, 54, 15,
    ARRAY['150g lentejas cocidas', '1/2 aguacate hass en cubos', '100g tomate cherry cortado en mitades', '50g pepino persa', '30g queso feta o tofu marinado', '1 cda vinagreta de limón y perejil'],
    'Mezclar en un tazón hondo las lentejas con los tomates cherry, el pepino y el queso feta. Incorporar el aguacate en cubos al final y aderezar suavemente con la vinagreta.',
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Mujer', 'Adelgazar'
),
(
    'Yogur Griego con Nueces, Canela y Manzana Verde',
    'Merienda',
    280, 20, 22, 11,
    ARRAY['200g yogur griego natural sin azúcar', '1/2 manzana verde en láminas', '20g nueces de nogal troceadas', '1/2 cdta canela molida'],
    'Servir el yogur en una copa o tazón pequeño. Disponer las láminas de manzana, rociar las nueces troceadas y espolvorear la canela.',
    'https://images.unsplash.com/photo-1488477181946-6428a0291777?q=80&w=600&auto=format&fit=crop',
    TRUE, NULL, 'Otro', 'Mantenimiento'
);
