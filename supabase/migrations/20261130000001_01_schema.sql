-- ============================================================================
-- Migración 01: Creación del Esquema y Tablas Principales de FitLife
-- Archivo: supabase/migrations/20261130000001_01_schema.sql
-- ============================================================================

-- Habilitar extensión UUID estándar si no está habilitada
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. Tabla: profiles (Extensión 1:1 de auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    full_name VARCHAR(120) NOT NULL,
    age SMALLINT NOT NULL DEFAULT 28,
    weight_kg NUMERIC(5,2) NOT NULL DEFAULT 75.00,
    height_cm NUMERIC(5,2) NOT NULL DEFAULT 178.00,
    gender VARCHAR(20) NOT NULL DEFAULT 'Hombre',
    pronouns VARCHAR(30) DEFAULT 'Él',
    fitness_goal VARCHAR(30) NOT NULL DEFAULT 'Aumentar masa',
    membership_tier VARCHAR(20) NOT NULL DEFAULT 'Básico',
    membership_status VARCHAR(20) NOT NULL DEFAULT 'activo',
    avatar_url TEXT DEFAULT NULL,
    theme_preference VARCHAR(10) NOT NULL DEFAULT 'dark',
    role VARCHAR(20) NOT NULL DEFAULT 'socio',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. Tabla: body_compositions (Historial de Masa Muscular, Grasa e IMC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.body_compositions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    muscle_kg NUMERIC(4,1) NOT NULL,
    fat_percentage NUMERIC(4,1) NOT NULL,
    bmi NUMERIC(4,1) NOT NULL,
    focus VARCHAR(20) NOT NULL DEFAULT 'Músculo',
    logged_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. Tabla: exercises (Catálogo OMS y Personalizados)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    code VARCHAR(50) NOT NULL,
    title VARCHAR(120) NOT NULL,
    target_muscle VARCHAR(100) NOT NULL,
    sets SMALLINT NOT NULL DEFAULT 4,
    reps VARCHAR(50) NOT NULL DEFAULT '10 - 12 reps',
    rest_seconds SMALLINT NOT NULL DEFAULT 60,
    instructions TEXT NOT NULL,
    image_url TEXT NOT NULL,
    is_superset BOOLEAN NOT NULL DEFAULT false,
    superset_note TEXT DEFAULT NULL,
    category_gender VARCHAR(20) NOT NULL DEFAULT 'Todos',
    category_goal VARCHAR(30) NOT NULL DEFAULT 'Todos',
    is_system BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 4. Tabla: workout_logs (Resumen Diario de Sesión)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.workout_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    workout_date DATE NOT NULL DEFAULT CURRENT_DATE,
    days_completed_count SMALLINT NOT NULL DEFAULT 1,
    minutes_trained SMALLINT NOT NULL DEFAULT 45,
    notes TEXT DEFAULT NULL,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. Tabla: workout_exercise_completions (Marcado Individual de Ejercicios)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.workout_exercise_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    exercise_id UUID NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    completion_date DATE NOT NULL DEFAULT CURRENT_DATE,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. Tabla: daily_water_logs (Hidratación en bloques de 250 ml)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_water_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    milliliters INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 7. Tabla: meals (Catálogo OMS y Recetas Personalizadas)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.meals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    title VARCHAR(120) NOT NULL,
    subtitle VARCHAR(180) NOT NULL,
    meal_time VARCHAR(20) NOT NULL DEFAULT '08:30',
    meal_category VARCHAR(20) NOT NULL DEFAULT 'desayuno',
    calories INTEGER NOT NULL,
    protein_grams NUMERIC(5,1) NOT NULL,
    carbs_grams NUMERIC(5,1) NOT NULL,
    fat_grams NUMERIC(5,1) NOT NULL,
    image_url TEXT NOT NULL,
    ingredients TEXT[] NOT NULL DEFAULT '{}',
    instructions TEXT[] NOT NULL DEFAULT '{}',
    is_custom BOOLEAN NOT NULL DEFAULT false,
    category_goal VARCHAR(30) NOT NULL DEFAULT 'Todos',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 8. Tabla: daily_meal_completions (Comidas Consumidas por Fecha)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_meal_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    meal_id UUID NOT NULL REFERENCES public.meals(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    consumption_date DATE NOT NULL DEFAULT CURRENT_DATE,
    consumed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 9. Tabla: gym_schedules (Reservas de Horarios Semanales)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gym_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    schedule_date DATE NOT NULL,
    schedule_time VARCHAR(20) NOT NULL DEFAULT '08:00 AM',
    routine_focus VARCHAR(100) NOT NULL,
    notes TEXT DEFAULT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 10. Tabla: gym_capacity_settings (Configuración de Aforo y Cupo)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.gym_capacity_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    max_capacity SMALLINT NOT NULL DEFAULT 80,
    current_occupancy_estimate SMALLINT NOT NULL DEFAULT 48,
    opening_hours VARCHAR(100) NOT NULL DEFAULT '06:00 - 22:00',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
