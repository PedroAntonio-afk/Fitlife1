-- ============================================================================
-- Seed de Desarrollo Local / Pruebas (supabase/seed.sql)
-- ============================================================================
-- Crea dos usuarios de prueba (Socio 1 y Socio 2) en auth.users para verificar
-- flujos multiusuario y aislamiento RLS real, manteniendo idempotencia estricta.
-- NOTA: Estas credenciales son EXCLUSIVAS para entorno de desarrollo/pruebas.

DO $$
DECLARE
    v_user1_id UUID := '11111111-1111-4111-8111-111111111111';
    v_user2_id UUID := '22222222-2222-4222-8222-222222222222';
    v_password_hash TEXT := crypt('FitLifeTest2026!', gen_salt('bf'));
BEGIN
    -- Usuario 1: Socio de prueba A
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_user1_id OR email = 'socio1.prueba@fitlife.local') THEN
        INSERT INTO auth.users (
            instance_id,
            id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            raw_app_meta_data,
            raw_user_meta_data,
            created_at,
            updated_at
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            v_user1_id,
            'authenticated',
            'authenticated',
            'socio1.prueba@fitlife.local',
            v_password_hash,
            NOW(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            jsonb_build_object(
                'full_name', 'Carlos Prueba Uno',
                'age', 27,
                'weight_kg', 78.5,
                'height_cm', 179,
                'gender', 'Hombre',
                'fitness_goal', 'Aumentar masa',
                'membership_tier', 'Pro'
            ),
            NOW(),
            NOW()
        );
    END IF;

    -- Usuario 2: Socio de prueba B
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_user2_id OR email = 'socio2.prueba@fitlife.local') THEN
        INSERT INTO auth.users (
            instance_id,
            id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            raw_app_meta_data,
            raw_user_meta_data,
            created_at,
            updated_at
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            v_user2_id,
            'authenticated',
            'authenticated',
            'socio2.prueba@fitlife.local',
            v_password_hash,
            NOW(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            jsonb_build_object(
                'full_name', 'Ana Prueba Dos',
                'age', 25,
                'weight_kg', 62.0,
                'height_cm', 166,
                'gender', 'Mujer',
                'fitness_goal', 'Adelgazar',
                'membership_tier', 'Intermedio'
            ),
            NOW(),
            NOW()
        );
    END IF;
END $$;

-- Datos reales de prueba asociados únicamente a cada usuario
INSERT INTO public.body_compositions (user_id, muscle_kg, fat_percentage, bmi, focus, logged_date)
SELECT
    '11111111-1111-4111-8111-111111111111',
    36.2,
    16.4,
    24.5,
    'Músculo',
    CURRENT_DATE
WHERE EXISTS (SELECT 1 FROM public.profiles WHERE id = '11111111-1111-4111-8111-111111111111')
  AND NOT EXISTS (
      SELECT 1 FROM public.body_compositions
      WHERE user_id = '11111111-1111-4111-8111-111111111111' AND logged_date = CURRENT_DATE
  );

INSERT INTO public.body_compositions (user_id, muscle_kg, fat_percentage, bmi, focus, logged_date)
SELECT
    '22222222-2222-4222-8222-222222222222',
    24.8,
    22.1,
    22.5,
    'Grasa',
    CURRENT_DATE
WHERE EXISTS (SELECT 1 FROM public.profiles WHERE id = '22222222-2222-4222-8222-222222222222')
  AND NOT EXISTS (
      SELECT 1 FROM public.body_compositions
      WHERE user_id = '22222222-2222-4222-8222-222222222222' AND logged_date = CURRENT_DATE
  );

INSERT INTO public.daily_water_logs (user_id, log_date, milliliters)
VALUES
    ('11111111-1111-4111-8111-111111111111', CURRENT_DATE, 1750),
    ('22222222-2222-4222-8222-222222222222', CURRENT_DATE, 1250)
ON CONFLICT (user_id, log_date) DO NOTHING;

INSERT INTO public.gym_schedules (user_id, schedule_date, schedule_time, routine_focus, notes)
SELECT
    '11111111-1111-4111-8111-111111111111',
    CURRENT_DATE + 1,
    '07:00 AM',
    'Hipertrofia Pecho y Espalda',
    'Reserva privada Socio 1'
WHERE EXISTS (SELECT 1 FROM public.profiles WHERE id = '11111111-1111-4111-8111-111111111111')
  AND NOT EXISTS (
      SELECT 1 FROM public.gym_schedules
      WHERE user_id = '11111111-1111-4111-8111-111111111111'
        AND schedule_date = CURRENT_DATE + 1
        AND schedule_time = '07:00 AM'
  );
