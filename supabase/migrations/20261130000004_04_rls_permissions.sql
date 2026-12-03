-- ============================================================================
-- Migración 04: Políticas de Seguridad Row Level Security (RLS) y Storage
-- Archivo: supabase/migrations/20261130000004_04_rls_permissions.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Función Helper: Verificación de Rol Administrador
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
$$;

-- ----------------------------------------------------------------------------
-- 1b. Permisos explícitos de esquema y tablas para roles anon / authenticated
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.body_compositions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercises TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_logs TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.workout_exercise_completions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.daily_water_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meals TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.daily_meal_completions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gym_schedules TO authenticated;
GRANT SELECT ON public.gym_capacity_settings TO anon, authenticated;
GRANT UPDATE ON public.gym_capacity_settings TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. Habilitar RLS en todas las tablas públicas
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_compositions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_exercise_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_water_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_meal_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gym_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gym_capacity_settings ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 3. Políticas para public.profiles
-- ----------------------------------------------------------------------------
-- Lectura: El socio solo ve su propio perfil; el admin ve todos
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (auth.uid() = id OR public.is_admin());

-- Actualización: El socio solo puede actualizar su propio perfil
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- Inserción de emergencia si un usuario autenticado aún no tiene perfil (solo como socio)
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
    ON public.profiles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = id AND role = 'socio');

-- Administración total para admins
DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all"
    ON public.profiles FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. Políticas para public.body_compositions
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "body_compositions_own_select" ON public.body_compositions;
CREATE POLICY "body_compositions_own_select"
    ON public.body_compositions FOR SELECT
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "body_compositions_own_insert" ON public.body_compositions;
CREATE POLICY "body_compositions_own_insert"
    ON public.body_compositions FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "body_compositions_own_update" ON public.body_compositions;
CREATE POLICY "body_compositions_own_update"
    ON public.body_compositions FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "body_compositions_own_delete" ON public.body_compositions;
CREATE POLICY "body_compositions_own_delete"
    ON public.body_compositions FOR DELETE
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. Políticas para public.exercises
-- ----------------------------------------------------------------------------
-- Lectura: Ejercicios del sistema (is_system = true) o ejercicios propios
DROP POLICY IF EXISTS "exercises_select_system_or_own" ON public.exercises;
CREATE POLICY "exercises_select_system_or_own"
    ON public.exercises FOR SELECT
    TO authenticated
    USING (is_system = true OR created_by = auth.uid() OR public.is_admin());

-- Inserción: Solo ejercicios propios (is_system = false)
DROP POLICY IF EXISTS "exercises_insert_own" ON public.exercises;
CREATE POLICY "exercises_insert_own"
    ON public.exercises FOR INSERT
    TO authenticated
    WITH CHECK (created_by = auth.uid() AND is_system = false);

-- Modificación: Solo el autor puede editar su propio ejercicio
DROP POLICY IF EXISTS "exercises_update_own" ON public.exercises;
CREATE POLICY "exercises_update_own"
    ON public.exercises FOR UPDATE
    TO authenticated
    USING (created_by = auth.uid() AND is_system = false)
    WITH CHECK (created_by = auth.uid() AND is_system = false);

-- Eliminación: Solo el autor puede eliminar su propio ejercicio
DROP POLICY IF EXISTS "exercises_delete_own" ON public.exercises;
CREATE POLICY "exercises_delete_own"
    ON public.exercises FOR DELETE
    TO authenticated
    USING (created_by = auth.uid() AND is_system = false);

-- Admin puede gestionar todo el catálogo
DROP POLICY IF EXISTS "exercises_admin_all" ON public.exercises;
CREATE POLICY "exercises_admin_all"
    ON public.exercises FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. Políticas para public.workout_logs
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "workout_logs_own_select" ON public.workout_logs;
CREATE POLICY "workout_logs_own_select"
    ON public.workout_logs FOR SELECT
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "workout_logs_own_insert" ON public.workout_logs;
CREATE POLICY "workout_logs_own_insert"
    ON public.workout_logs FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "workout_logs_own_update" ON public.workout_logs;
CREATE POLICY "workout_logs_own_update"
    ON public.workout_logs FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "workout_logs_own_delete" ON public.workout_logs;
CREATE POLICY "workout_logs_own_delete"
    ON public.workout_logs FOR DELETE
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. Políticas para public.workout_exercise_completions
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "exercise_completions_own_select" ON public.workout_exercise_completions;
CREATE POLICY "exercise_completions_own_select"
    ON public.workout_exercise_completions FOR SELECT
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "exercise_completions_own_insert" ON public.workout_exercise_completions;
CREATE POLICY "exercise_completions_own_insert"
    ON public.workout_exercise_completions FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "exercise_completions_own_delete" ON public.workout_exercise_completions;
CREATE POLICY "exercise_completions_own_delete"
    ON public.workout_exercise_completions FOR DELETE
    TO authenticated
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 8. Políticas para public.daily_water_logs
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "water_logs_own_select" ON public.daily_water_logs;
CREATE POLICY "water_logs_own_select"
    ON public.daily_water_logs FOR SELECT
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "water_logs_own_insert" ON public.daily_water_logs;
CREATE POLICY "water_logs_own_insert"
    ON public.daily_water_logs FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "water_logs_own_update" ON public.daily_water_logs;
CREATE POLICY "water_logs_own_update"
    ON public.daily_water_logs FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 9. Políticas para public.meals
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "meals_select_system_or_own" ON public.meals;
CREATE POLICY "meals_select_system_or_own"
    ON public.meals FOR SELECT
    TO authenticated
    USING (is_custom = false OR created_by = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "meals_insert_own" ON public.meals;
CREATE POLICY "meals_insert_own"
    ON public.meals FOR INSERT
    TO authenticated
    WITH CHECK (created_by = auth.uid() AND is_custom = true);

DROP POLICY IF EXISTS "meals_update_own" ON public.meals;
CREATE POLICY "meals_update_own"
    ON public.meals FOR UPDATE
    TO authenticated
    USING (created_by = auth.uid() AND is_custom = true)
    WITH CHECK (created_by = auth.uid() AND is_custom = true);

DROP POLICY IF EXISTS "meals_delete_own" ON public.meals;
CREATE POLICY "meals_delete_own"
    ON public.meals FOR DELETE
    TO authenticated
    USING (created_by = auth.uid() AND is_custom = true);

DROP POLICY IF EXISTS "meals_admin_all" ON public.meals;
CREATE POLICY "meals_admin_all"
    ON public.meals FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 10. Políticas para public.daily_meal_completions
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "meal_completions_own_select" ON public.daily_meal_completions;
CREATE POLICY "meal_completions_own_select"
    ON public.daily_meal_completions FOR SELECT
    TO authenticated
    USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "meal_completions_own_insert" ON public.daily_meal_completions;
CREATE POLICY "meal_completions_own_insert"
    ON public.daily_meal_completions FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "meal_completions_own_delete" ON public.daily_meal_completions;
CREATE POLICY "meal_completions_own_delete"
    ON public.daily_meal_completions FOR DELETE
    TO authenticated
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 11. Políticas para public.gym_schedules
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "gym_schedules_own_select" ON public.gym_schedules;
CREATE POLICY "gym_schedules_own_select"
    ON public.gym_schedules FOR SELECT
    TO authenticated
    USING (
        user_id = auth.uid() OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'entrenador'))
    );

DROP POLICY IF EXISTS "gym_schedules_own_insert" ON public.gym_schedules;
CREATE POLICY "gym_schedules_own_insert"
    ON public.gym_schedules FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "gym_schedules_own_update" ON public.gym_schedules;
CREATE POLICY "gym_schedules_own_update"
    ON public.gym_schedules FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "gym_schedules_own_delete" ON public.gym_schedules;
CREATE POLICY "gym_schedules_own_delete"
    ON public.gym_schedules FOR DELETE
    TO authenticated
    USING (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 12. Políticas para public.gym_capacity_settings
-- ----------------------------------------------------------------------------
-- Lectura pública universal (permite ver el aforo en vivo incluso antes de login)
DROP POLICY IF EXISTS "gym_capacity_select_public" ON public.gym_capacity_settings;
CREATE POLICY "gym_capacity_select_public"
    ON public.gym_capacity_settings FOR SELECT
    TO anon, authenticated
    USING (true);

-- Modificación exclusiva por administradores
DROP POLICY IF EXISTS "gym_capacity_admin_update" ON public.gym_capacity_settings;
CREATE POLICY "gym_capacity_admin_update"
    ON public.gym_capacity_settings FOR UPDATE
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 13. Configuración de Supabase Storage (Buckets y Políticas)
-- ----------------------------------------------------------------------------
-- Creación de buckets en storage.buckets si no existen
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
    ('avatars', 'avatars', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
    ('meal-photos', 'meal-photos', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage para avatars (Público de lectura, escritura propia)
DROP POLICY IF EXISTS "avatars_select_public" ON storage.objects;
CREATE POLICY "avatars_select_public"
    ON storage.objects FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_insert_own" ON storage.objects;
CREATE POLICY "avatars_insert_own"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'avatars' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "avatars_update_own" ON storage.objects;
CREATE POLICY "avatars_update_own"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'avatars' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "avatars_delete_own" ON storage.objects;
CREATE POLICY "avatars_delete_own"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'avatars' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

-- Políticas de Storage para meal-photos (Privadas por carpeta de usuario o admin)
DROP POLICY IF EXISTS "meal_photos_select_auth" ON storage.objects;
CREATE POLICY "meal_photos_select_auth"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'meal-photos' AND (
            (storage.foldername(name))[1] = auth.uid()::text OR
            public.is_admin()
        )
    );

DROP POLICY IF EXISTS "meal_photos_insert_own" ON storage.objects;
CREATE POLICY "meal_photos_insert_own"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'meal-photos' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "meal_photos_update_own" ON storage.objects;
CREATE POLICY "meal_photos_update_own"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'meal-photos' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

DROP POLICY IF EXISTS "meal_photos_delete_own" ON storage.objects;
CREATE POLICY "meal_photos_delete_own"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'meal-photos' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );
