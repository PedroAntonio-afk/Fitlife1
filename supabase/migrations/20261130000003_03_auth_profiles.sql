-- ============================================================================
-- Migración 03: Integración con Supabase Auth, Perfiles y Triggers Seguros
-- Archivo: supabase/migrations/20261130000003_03_auth_profiles.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Función para actualizar automáticamente updated_at
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

-- Triggers de actualización de fecha
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_water_updated_at ON public.daily_water_logs;
CREATE TRIGGER trg_water_updated_at
    BEFORE UPDATE ON public.daily_water_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_capacity_updated_at ON public.gym_capacity_settings;
CREATE TRIGGER trg_capacity_updated_at
    BEFORE UPDATE ON public.gym_capacity_settings
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Función Trigger: Creación automática de perfil al registrarse en auth.users
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    meta_name TEXT;
    meta_gender TEXT;
    meta_goal TEXT;
    meta_weight NUMERIC(5,2);
    meta_height NUMERIC(5,2);
    meta_age SMALLINT;
BEGIN
    -- Extraer metadatos si fueron provistos en el registro de Supabase Auth
    meta_name := COALESCE(NEW.raw_user_meta_data->>'full_name', 'Socio FitLife');
    meta_gender := COALESCE(NEW.raw_user_meta_data->>'gender', 'Hombre');
    meta_goal := COALESCE(NEW.raw_user_meta_data->>'fitness_goal', 'Aumentar masa');
    
    meta_weight := COALESCE(NULLIF(NEW.raw_user_meta_data->>'weight_kg', '')::NUMERIC, 75.00);
    IF meta_weight < 30.00 OR meta_weight > 350.00 THEN
        meta_weight := 75.00;
    END IF;

    meta_height := COALESCE(NULLIF(NEW.raw_user_meta_data->>'height_cm', '')::NUMERIC, 178.00);
    IF meta_height < 100.00 OR meta_height > 250.00 THEN
        meta_height := 178.00;
    END IF;

    meta_age := COALESCE(NULLIF(NEW.raw_user_meta_data->>'age', '')::SMALLINT, 28);
    IF meta_age < 14 OR meta_age > 99 THEN
        meta_age := 28;
    END IF;

    -- Insertar el perfil inicial vinculado 1:1
    INSERT INTO public.profiles (
        id,
        full_name,
        age,
        weight_kg,
        height_cm,
        gender,
        pronouns,
        fitness_goal,
        membership_tier,
        membership_status,
        avatar_url,
        theme_preference,
        role
    ) VALUES (
        NEW.id,
        meta_name,
        meta_age,
        meta_weight,
        meta_height,
        meta_gender,
        CASE WHEN meta_gender = 'Mujer' THEN 'Ella' WHEN meta_gender = 'Otro' THEN 'Elle' ELSE 'Él' END,
        meta_goal,
        'Básico',
        'activo',
        NEW.raw_user_meta_data->>'avatar_url',
        'dark',
        'socio' -- Siempre inicia como socio, nunca admin
    );

    RETURN NEW;
END;
$$;

-- Trigger que se dispara automáticamente al crear usuario en Supabase Auth
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Trigger de Seguridad: Protección contra auto-elevación del campo role
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
    -- Si el rol está cambiando
    IF NEW.role IS DISTINCT FROM OLD.role THEN
        -- Solo un administrador autenticado puede cambiar roles
        IF NOT EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role = 'admin'
        ) THEN
            -- Revertir el intento de cambio de rol al valor anterior
            NEW.role := OLD.role;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.protect_profile_role();
