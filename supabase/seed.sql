-- ============================================================================
-- FITLIFE / MI GIMNASIO PRO - DATOS DE PRUEBA (SEED DATA)
-- ============================================================================
-- Propósito: Cargar datos de prueba realistas para pruebas de desarrollo local.
-- NOTA IMPORTANTE: Este script solo debe ejecutarse tras la aprobación del profesor
-- y la ejecución de las migraciones base.
-- ============================================================================

DO $$
DECLARE
    v_user1_id UUID := 'a1111111-1111-1111-1111-111111111111';
    v_user2_id UUID := 'b2222222-2222-2222-2222-222222222222';
    v_admin_id UUID := 'c3333333-3333-3333-3333-333333333333';
    v_ex1_id UUID;
    v_ex2_id UUID;
    v_workout1_id UUID;
    v_workout2_id UUID;
BEGIN
    -- 1. CREACIÓN DE USUARIOS DE PRUEBA EN AUTH.USERS (Entorno local Supabase)
    -- Contraseña genérica de prueba para todos: 'Password123!'
    -- Hash bcrypt estándar generado para pruebas locales
    INSERT INTO auth.users (
        id, instance_id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES
    (
        v_user1_id,
        '00000000-0000-0000-0000-000000000000',
        'authenticated',
        'authenticated',
        'estudiante1@fitlife.demo',
        crypt('Password123!', gen_salt('bf')),
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{"full_name": "Carlos Mendoza", "gender": "Hombre", "fitness_goal": "Aumentar masa muscular"}',
        NOW() - INTERVAL '30 days',
        NOW()
    ),
    (
        v_user2_id,
        '00000000-0000-0000-0000-000000000000',
        'authenticated',
        'authenticated',
        'estudiante2@fitlife.demo',
        crypt('Password123!', gen_salt('bf')),
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{"full_name": "Valeria Silva", "gender": "Mujer", "fitness_goal": "Adelgazar"}',
        NOW() - INTERVAL '15 days',
        NOW()
    ),
    (
        v_admin_id,
        '00000000-0000-0000-0000-000000000000',
        'authenticated',
        'authenticated',
        'profesor.admin@fitlife.demo',
        crypt('AdminPass2026!', gen_salt('bf')),
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{"full_name": "Profesor Evaluador", "gender": "Otro", "fitness_goal": "Mantenimiento"}',
        NOW() - INTERVAL '60 days',
        NOW()
    )
    ON CONFLICT (id) DO NOTHING;

    -- Actualizar perfiles automáticos generados por el trigger
    UPDATE public.profiles
    SET
        full_name = 'Carlos Mendoza',
        gender = 'Hombre',
        fitness_goal = 'Aumentar masa muscular',
        membership_tier = 'PRO',
        weight_kg = 74.5,
        height_cm = 178.0,
        age = 22,
        weekly_training_goal = 4,
        role = 'student'
    WHERE id = v_user1_id;

    UPDATE public.profiles
    SET
        full_name = 'Valeria Silva',
        gender = 'Mujer',
        fitness_goal = 'Adelgazar',
        membership_tier = 'BLACK',
        weight_kg = 58.0,
        height_cm = 164.0,
        age = 21,
        weekly_training_goal = 5,
        role = 'student'
    WHERE id = v_user2_id;

    UPDATE public.profiles
    SET
        full_name = 'Profesor Evaluador',
        gender = 'Otro',
        fitness_goal = 'Mantenimiento',
        membership_tier = 'BLACK',
        weight_kg = 75.0,
        height_cm = 175.0,
        age = 38,
        weekly_training_goal = 3,
        role = 'admin'
    WHERE id = v_admin_id;

    -- 2. REGISTROS DE COMPOSICIÓN CORPORAL (HISTORIAL DE PROGRESO)
    INSERT INTO public.body_compositions (
        user_id, weight_kg, height_cm, bmi, body_fat_percentage,
        muscle_mass_kg, fat_mass_kg, classification, notes, recorded_at
    ) VALUES
    (
        v_user1_id, 72.0, 178.0, 22.72, 16.5, 34.0, 11.8,
        'Peso saludable', 'Evaluación inicial al inscribirse al gimnasio', NOW() - INTERVAL '30 days'
    ),
    (
        v_user1_id, 74.5, 178.0, 23.51, 15.2, 35.8, 11.3,
        'Peso saludable', 'Avance tras 4 semanas de hipertrofia y dieta alta en proteínas', NOW()
    ),
    (
        v_user2_id, 61.0, 164.0, 22.68, 26.0, 23.5, 15.8,
        'Peso saludable', 'Medición inicial', NOW() - INTERVAL '15 days'
    ),
    (
        v_user2_id, 58.0, 164.0, 21.56, 23.8, 23.8, 13.8,
        'Peso saludable', 'Descenso de 3 kg de grasa manteniendo masa muscular magra', NOW()
    );

    -- 3. EJERCICIO PERSONALIZADO CREADO POR EL USUARIO 1
    INSERT INTO public.exercises (
        code, title, details, target_muscle, instructions, rest_seconds,
        image_url, is_system, created_by, target_gender, target_goal
    ) VALUES
    (
        'EX-CUST-CARLOS-01',
        'Curl de Bíceps en Banco Scott con Barra Z',
        '3 series | 12 reps | 60s descanso',
        'Bíceps braquial y braquiorradial',
        'Apoyar la parte superior de los brazos completamente en el cojín inclinado. Subir contrayendo los bíceps y bajar lento.',
        60,
        'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=600&auto=format&fit=crop',
        FALSE, v_user1_id, 'Hombre', 'Aumentar masa muscular'
    )
    ON CONFLICT (code) DO NOTHING;

    -- Obtener IDs de ejercicios para los registros de entrenamiento
    SELECT id INTO v_ex1_id FROM public.exercises WHERE code = 'EX-SYS-001' LIMIT 1;
    SELECT id INTO v_ex2_id FROM public.exercises WHERE code = 'EX-SYS-002' LIMIT 1;

    -- 4. LOGS DE ENTRENAMIENTO SEMANAL
    -- Carlos Mendoza: Día 1 completado ayer
    INSERT INTO public.workout_logs (
        id, user_id, workout_date, completed, completed_at, weekly_session_number,
        total_exercises, completed_exercises, notes
    ) VALUES (
        'd1111111-1111-1111-1111-111111111111',
        v_user1_id, CURRENT_DATE - 1, TRUE, NOW() - INTERVAL '1 day', 1, 5, 5,
        'Excelente sesión de pecho y tríceps con muy buena congestión muscular'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Carlos Mendoza: Día 2 completado hoy
    INSERT INTO public.workout_logs (
        id, user_id, workout_date, completed, completed_at, weekly_session_number,
        total_exercises, completed_exercises, notes
    ) VALUES (
        'd2222222-2222-2222-2222-222222222222',
        v_user1_id, CURRENT_DATE, TRUE, NOW() - INTERVAL '2 hours', 2, 5, 5,
        'Día de pierna y sentadillas pesadas. Objetivo de la semana al 50%'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Detalle de ejercicios completados para la sesión de hoy de Carlos
    IF v_ex1_id IS NOT NULL THEN
        INSERT INTO public.workout_exercise_completions (
            workout_log_id, exercise_id, exercise_code, exercise_title,
            sets_completed, reps_completed, weight_used_kg, completed
        ) VALUES
        ('d2222222-2222-2222-2222-222222222222', v_ex1_id, 'EX-SYS-001', 'Press de Banca Plano con Barra', 4, 10, 80.0, TRUE)
        ON CONFLICT (workout_log_id, exercise_id) DO NOTHING;
    END IF;

    IF v_ex2_id IS NOT NULL THEN
        INSERT INTO public.workout_exercise_completions (
            workout_log_id, exercise_id, exercise_code, exercise_title,
            sets_completed, reps_completed, weight_used_kg, completed
        ) VALUES
        ('d2222222-2222-2222-2222-222222222222', v_ex2_id, 'EX-SYS-002', 'Sentadilla Trasera Profunda', 4, 10, 100.0, TRUE)
        ON CONFLICT (workout_log_id, exercise_id) DO NOTHING;
    END IF;

    -- 5. CONSUMO DE AGUA DIARIO (SEGUIMIENTO DE HIDRATACIÓN)
    INSERT INTO public.daily_water_logs (user_id, log_date, glasses_drank, daily_goal_glasses, milliliter_per_glass)
    VALUES
        (v_user1_id, CURRENT_DATE - 1, 8, 8, 250),
        (v_user1_id, CURRENT_DATE, 5, 8, 250),
        (v_user2_id, CURRENT_DATE, 6, 8, 250)
    ON CONFLICT (user_id, log_date) DO UPDATE SET
        glasses_drank = EXCLUDED.glasses_drank;

    -- 6. REGISTRO DE CUMPLIMIENTO NUTRICIONAL
    INSERT INTO public.daily_meal_completions (
        user_id, log_date, meal_time, meal_title, calories,
        protein_grams, carbs_grams, fats_grams, notes
    ) VALUES
    (
        v_user1_id, CURRENT_DATE, 'Desayuno',
        'Tazón Energético de Avena, Frutos Rojos y Chía',
        420, 24, 52, 12, 'Consumido a las 08:30 AM tras despertar'
    ),
    (
        v_user1_id, CURRENT_DATE, 'Almuerzo',
        'Pechuga de Pollo a la Plancha con Quinoa y Espárragos',
        580, 48, 45, 14, 'Almuerzo post-entreno con alta carga de proteína'
    );

END $$;
