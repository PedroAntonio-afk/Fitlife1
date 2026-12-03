-- ============================================================================
-- Pruebas de Integridad, Triggers y Aislamiento RLS (FitLife)
-- Archivo: supabase/tests/01_rls_and_integrity_tests.sql
-- ============================================================================
-- Ejecuta dentro de una transacción con ROLLBACK al final para no dejar basura
-- ni alterar los datos existentes del proyecto.

BEGIN;

DO $$
DECLARE
    v_user1_id UUID := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    v_user2_id UUID := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    v_role_after TEXT;
    v_visible_count INTEGER;
    v_updated_rows INTEGER;
    v_custom_meal_id UUID;
    v_custom_exercise_id UUID;
BEGIN
    -- ------------------------------------------------------------------------
    -- 1. Crear dos usuarios temporales y validar trigger handle_new_user()
    -- ------------------------------------------------------------------------
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        v_user1_id, 'authenticated', 'authenticated',
        'test_rls_u1@fitlife.local', crypt('TestPass123!', gen_salt('bf')), NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Test User 1","age":26,"weight_kg":74,"height_cm":176,"gender":"Hombre","fitness_goal":"Aumentar masa"}'::jsonb,
        NOW(), NOW()
    );

    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        v_user2_id, 'authenticated', 'authenticated',
        'test_rls_u2@fitlife.local', crypt('TestPass123!', gen_salt('bf')), NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"full_name":"Test User 2","age":29,"weight_kg":63,"height_cm":165,"gender":"Mujer","fitness_goal":"Adelgazar"}'::jsonb,
        NOW(), NOW()
    );

    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_user1_id AND role = 'socio') THEN
        RAISE EXCEPTION 'FAIL Test 1A: handle_new_user no creó perfil socio para user1';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_user2_id AND role = 'socio') THEN
        RAISE EXCEPTION 'FAIL Test 1B: handle_new_user no creó perfil socio para user2';
    END IF;

    -- ------------------------------------------------------------------------
    -- 2. Validar constraints CHECK y UNIQUE (CP-08, CP-09)
    -- ------------------------------------------------------------------------
    BEGIN
        INSERT INTO public.daily_water_logs (user_id, log_date, milliliters)
        VALUES (v_user1_id, CURRENT_DATE, -50);
        RAISE EXCEPTION 'FAIL Test 2A: Permitió mililitros negativos en daily_water_logs';
    EXCEPTION
        WHEN check_violation THEN NULL;
    END;

    BEGIN
        INSERT INTO public.workout_logs (user_id, workout_date, days_completed_count, minutes_trained)
        VALUES (v_user1_id, CURRENT_DATE, 1, 45);
        INSERT INTO public.workout_logs (user_id, workout_date, days_completed_count, minutes_trained)
        VALUES (v_user1_id, CURRENT_DATE, 2, 50);
        RAISE EXCEPTION 'FAIL Test 2B: Permitió duplicar workout_date para el mismo usuario';
    EXCEPTION
        WHEN unique_violation THEN NULL;
    END;

    -- ------------------------------------------------------------------------
    -- 3. Simular sesión autenticada de Usuario 1: crear registros privados
    -- ------------------------------------------------------------------------
    PERFORM set_config('role', 'authenticated', true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    PERFORM set_config('request.jwt.claim.sub', v_user1_id::text, true);

    INSERT INTO public.body_compositions (user_id, muscle_kg, fat_percentage, bmi, focus, logged_date)
    VALUES (v_user1_id, 34.5, 16.0, 23.9, 'Músculo', CURRENT_DATE);

    INSERT INTO public.exercises (
        created_by, code, title, target_muscle, sets, reps, rest_seconds,
        instructions, is_superset, category_gender, category_goal, is_system
    ) VALUES (
        v_user1_id, 'CUST-01', 'Curl martillo privado U1', 'Bíceps y braquiorradial',
        3, '12 reps', 60, 'Mantén codos pegados al torso.', FALSE, 'Todos', 'Aumentar masa', FALSE
    ) RETURNING id INTO v_custom_exercise_id;

    INSERT INTO public.meals (
        created_by, title, subtitle, meal_time, meal_category, calories,
        protein_grams, carbs_grams, fat_grams, ingredients, instructions,
        is_custom, category_goal
    ) VALUES (
        v_user1_id, 'Batido privado U1', 'Receta propia del socio 1', '10:30 AM', 'snack',
        380, 32, 42, 8, ARRAY['Leche', 'Avena', 'Proteína'], ARRAY['Licuar 30 segundos'],
        TRUE, 'Aumentar masa'
    ) RETURNING id INTO v_custom_meal_id;

    -- Test 4: Intentar auto-elevación a admin (el trigger trg_protect_profile_role debe revertirlo o rechazarlo)
    BEGIN
        UPDATE public.profiles SET role = 'admin' WHERE id = v_user1_id;
    EXCEPTION
        WHEN others THEN NULL;
    END;

    SELECT role INTO v_role_after FROM public.profiles WHERE id = v_user1_id;
    IF v_role_after IS DISTINCT FROM 'socio' THEN
        RAISE EXCEPTION 'FAIL Test 4: El usuario pudo auto-elevar su role a %', v_role_after;
    END IF;

    -- ------------------------------------------------------------------------
    -- 5. Cambiar a sesión autenticada de Usuario 2: verificar aislamiento RLS
    -- ------------------------------------------------------------------------
    PERFORM set_config('request.jwt.claim.sub', v_user2_id::text, true);

    -- U2 no debe ver el perfil, composición, ejercicio privado ni comida privada de U1
    SELECT COUNT(*) INTO v_visible_count FROM public.profiles WHERE id = v_user1_id;
    IF v_visible_count <> 0 THEN
        RAISE EXCEPTION 'FAIL Test 5A: User2 pudo leer profile de User1';
    END IF;

    SELECT COUNT(*) INTO v_visible_count FROM public.body_compositions WHERE user_id = v_user1_id;
    IF v_visible_count <> 0 THEN
        RAISE EXCEPTION 'FAIL Test 5B: User2 pudo leer body_compositions de User1';
    END IF;

    SELECT COUNT(*) INTO v_visible_count FROM public.exercises WHERE id = v_custom_exercise_id;
    IF v_visible_count <> 0 THEN
        RAISE EXCEPTION 'FAIL Test 5C: User2 pudo leer ejercicio personalizado de User1';
    END IF;

    SELECT COUNT(*) INTO v_visible_count FROM public.meals WHERE id = v_custom_meal_id;
    IF v_visible_count <> 0 THEN
        RAISE EXCEPTION 'FAIL Test 5D: User2 pudo leer comida personalizada de User1';
    END IF;

    -- U2 SÍ debe ver ejercicios y comidas del catálogo del sistema
    SELECT COUNT(*) INTO v_visible_count FROM public.exercises WHERE is_system = TRUE;
    IF v_visible_count = 0 THEN
        RAISE EXCEPTION 'FAIL Test 5E: User2 no puede leer ejercicios del sistema';
    END IF;

    SELECT COUNT(*) INTO v_visible_count FROM public.meals WHERE is_custom = FALSE;
    IF v_visible_count = 0 THEN
        RAISE EXCEPTION 'FAIL Test 5F: User2 no puede leer comidas base del sistema';
    END IF;

    -- U2 NO debe poder actualizar el perfil ni los registros de U1
    UPDATE public.profiles SET full_name = 'Hackeado' WHERE id = v_user1_id;
    GET DIAGNOSTICS v_updated_rows = ROW_COUNT;
    IF v_updated_rows <> 0 THEN
        RAISE EXCEPTION 'FAIL Test 5G: User2 pudo modificar profile de User1';
    END IF;

    -- Restaurar rol de sesión antes de concluir
    RESET ROLE;

    RAISE NOTICE 'OK: Todas las pruebas de integridad, triggers y aislamiento RLS pasaron correctamente.';
END $$;

ROLLBACK;
