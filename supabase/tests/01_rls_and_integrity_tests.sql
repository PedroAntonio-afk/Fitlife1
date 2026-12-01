-- ============================================================================
-- FITLIFE / MI GIMNASIO PRO - SCRIPT DE PRUEBAS AUTOMATIZADAS DE SEGURIDAD Y RLS
-- ============================================================================
-- Archivo: supabase/tests/01_rls_and_integrity_tests.sql
-- Propósito: Validar que las restricciones de dominio (CHECK), llaves foráneas (FK),
-- disparadores (TRIGGERS) y políticas de aislamiento RLS se comporten exactamente
-- como lo requiere la especificación del sistema.
-- ============================================================================

-- INICIO DE TRANSACCIÓN DE PRUEBA (Se revierte al final para no alterar la BD)
BEGIN;

DO $$
BEGIN
    RAISE NOTICE '=============================================================';
    RAISE NOTICE 'INICIANDO BATERÍA DE PRUEBAS DE INTEGRIDAD Y SEGURIDAD FITLIFE';
    RAISE NOTICE '=============================================================';
END $$;

-- ----------------------------------------------------------------------------
-- PRUEBA 1: Restricción CHECK de Peso Válido (30 kg - 350 kg)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    v_error_caught BOOLEAN := FALSE;
BEGIN
    BEGIN
        INSERT INTO public.body_compositions (
            user_id, weight_kg, height_cm, bmi, body_fat_percentage, classification
        ) VALUES (
            'a1111111-1111-1111-1111-111111111111', 1000.0, 178.0, 315.6, 90.0, 'Error intencional'
        );
    EXCEPTION WHEN check_violation THEN
        v_error_caught := TRUE;
    END;

    IF v_error_caught THEN
        RAISE NOTICE 'PRUEBA 1 SUPERADA: El sistema rechazó exitosamente un peso absurdo de 1000 kg (CHECK ck_body_compositions_weight).';
    ELSE
        RAISE EXCEPTION 'FALLO EN PRUEBA 1: El sistema permitió insertar un peso de 1000 kg.';
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- PRUEBA 2: Restricción CHECK de Altura Válida (100 cm - 250 cm)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    v_error_caught BOOLEAN := FALSE;
BEGIN
    BEGIN
        INSERT INTO public.body_compositions (
            user_id, weight_kg, height_cm, bmi, body_fat_percentage, classification
        ) VALUES (
            'a1111111-1111-1111-1111-111111111111', 70.0, 45.0, 345.6, 20.0, 'Error intencional'
        );
    EXCEPTION WHEN check_violation THEN
        v_error_caught := TRUE;
    END;

    IF v_error_caught THEN
        RAISE NOTICE 'PRUEBA 2 SUPERADA: El sistema rechazó exitosamente una altura inválida de 45 cm (CHECK ck_body_compositions_height).';
    ELSE
        RAISE EXCEPTION 'FALLO EN PRUEBA 2: El sistema permitió insertar una altura de 45 cm.';
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- PRUEBA 3: Restricción de Dominio en Género (Hombre, Mujer, Otro)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    v_error_caught BOOLEAN := FALSE;
BEGIN
    BEGIN
        UPDATE public.profiles
        SET gender = 'Alien'
        WHERE id = 'a1111111-1111-1111-1111-111111111111';
    EXCEPTION WHEN check_violation THEN
        v_error_caught := TRUE;
    END;

    IF v_error_caught THEN
        RAISE NOTICE 'PRUEBA 3 SUPERADA: El sistema rechazó exitosamente un valor no permitido en género (CHECK ck_profiles_gender).';
    ELSE
        RAISE EXCEPTION 'FALLO EN PRUEBA 3: El sistema permitió asignar un género no válido.';
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- PRUEBA 4: Prevención de Elevación de Privilegios mediante Trigger
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    v_error_caught BOOLEAN := FALSE;
BEGIN
    -- Simular contexto de usuario estudiante autenticado
    PERFORM set_config('request.jwt.claim.sub', 'a1111111-1111-1111-1111-111111111111', TRUE);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', TRUE);

    BEGIN
        -- Intentar cambiarse a rol admin
        UPDATE public.profiles
        SET role = 'admin'
        WHERE id = 'a1111111-1111-1111-1111-111111111111';
    EXCEPTION WHEN OTHERS THEN
        v_error_caught := TRUE;
    END;

    IF v_error_caught THEN
        RAISE NOTICE 'PRUEBA 4 SUPERADA: El trigger trg_protect_profile_role impidió que un usuario se auto-asigne rol admin.';
    ELSE
        RAISE EXCEPTION 'FALLO EN PRUEBA 4: El usuario logró auto-ascenderse a admin.';
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- PRUEBA 5: Integridad Referencial ON DELETE RESTRICT en Ejercicios
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    v_error_caught BOOLEAN := FALSE;
    v_ex_id UUID;
BEGIN
    SELECT exercise_id INTO v_ex_id FROM public.workout_exercise_completions LIMIT 1;

    IF v_ex_id IS NOT NULL THEN
        BEGIN
            -- Intentar borrar el ejercicio que ya tiene historiales asociados
            DELETE FROM public.exercises WHERE id = v_ex_id;
        EXCEPTION WHEN foreign_key_violation THEN
            v_error_caught := TRUE;
        END;

        IF v_error_caught THEN
            RAISE NOTICE 'PRUEBA 5 SUPERADA: ON DELETE RESTRICT protegió el ejercicio referenciado en historiales de entrenamiento.';
        ELSE
            RAISE EXCEPTION 'FALLO EN PRUEBA 5: Se eliminó un ejercicio que tenía referencias históricas.';
        END IF;
    ELSE
        RAISE NOTICE 'PRUEBA 5 OMITIDA: No hay ejercicios completados en el lote actual para verificar.';
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- PRUEBA 6: Simulación de Aislamiento RLS en Consultas de Datos Privados
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    v_count INT;
BEGIN
    -- Simular que la sesión es del Usuario 1 (Carlos Mendoza)
    PERFORM set_config('role', 'authenticated', TRUE);
    PERFORM set_config('request.jwt.claims', '{"sub": "a1111111-1111-1111-1111-111111111111", "role": "authenticated"}', TRUE);

    -- Intentar consultar los registros de hidratación del Usuario 2 (Valeria Silva)
    SELECT COUNT(*) INTO v_count
    FROM public.daily_water_logs
    WHERE user_id = 'b2222222-2222-2222-2222-222222222222';

    IF v_count = 0 THEN
        RAISE NOTICE 'PRUEBA 6 SUPERADA: La política RLS ocultó completamente los datos privados del Usuario 2 ante el Usuario 1.';
    ELSE
        RAISE EXCEPTION 'FALLO EN PRUEBA 6: Fuga de datos privados detectada a través de RLS.';
    END IF;
END $$;

-- FINALIZACIÓN DE PRUEBAS
DO $$
BEGIN
    RAISE NOTICE '=============================================================';
    RAISE NOTICE 'TODAS LAS PRUEBAS DE SEGURIDAD E INTEGRIDAD CONCLUYERON CON ÉXITO';
    RAISE NOTICE '=============================================================';
END $$;

-- Revertimos para que la base de datos quede exactamente en su estado original
ROLLBACK;
