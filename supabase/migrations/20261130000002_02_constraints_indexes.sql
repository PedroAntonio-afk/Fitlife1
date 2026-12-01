-- ============================================================================
-- Migración 02: Restricciones de Integridad y Creación de Índices
-- Archivo: supabase/migrations/20261130000002_02_constraints_indexes.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Restricciones CHECK para validaciones biológicas y de negocio
-- ----------------------------------------------------------------------------

-- Perfiles
ALTER TABLE public.profiles
    ADD CONSTRAINT chk_profiles_age CHECK (age >= 14 AND age <= 99),
    ADD CONSTRAINT chk_profiles_weight CHECK (weight_kg >= 30.00 AND weight_kg <= 350.00),
    ADD CONSTRAINT chk_profiles_height CHECK (height_cm >= 100.00 AND height_cm <= 250.00),
    ADD CONSTRAINT chk_profiles_gender CHECK (gender IN ('Hombre', 'Mujer', 'Otro')),
    ADD CONSTRAINT chk_profiles_goal CHECK (fitness_goal IN ('Aumentar masa', 'Adelgazar', 'Ganar fuerza')),
    ADD CONSTRAINT chk_profiles_tier CHECK (membership_tier IN ('Básico', 'Intermedio', 'Pro')),
    ADD CONSTRAINT chk_profiles_status CHECK (membership_status IN ('activo', 'vencido', 'pendiente_pago')),
    ADD CONSTRAINT chk_profiles_theme CHECK (theme_preference IN ('dark', 'light')),
    ADD CONSTRAINT chk_profiles_role CHECK (role IN ('socio', 'entrenador', 'admin'));

-- Composición corporal
ALTER TABLE public.body_compositions
    ADD CONSTRAINT chk_body_comp_muscle CHECK (muscle_kg >= 10.0 AND muscle_kg <= 150.0),
    ADD CONSTRAINT chk_body_comp_fat CHECK (fat_percentage >= 3.0 AND fat_percentage <= 65.0),
    ADD CONSTRAINT chk_body_comp_bmi CHECK (bmi >= 10.0 AND bmi <= 70.0),
    ADD CONSTRAINT chk_body_comp_focus CHECK (focus IN ('Músculo', 'Grasa', 'Recomposición'));

-- Ejercicios
ALTER TABLE public.exercises
    ADD CONSTRAINT chk_exercises_sets CHECK (sets >= 1 AND sets <= 20),
    ADD CONSTRAINT chk_exercises_rest CHECK (rest_seconds >= 15 AND rest_seconds <= 300),
    ADD CONSTRAINT chk_exercises_gender CHECK (category_gender IN ('Hombre', 'Mujer', 'Otro', 'Todos')),
    ADD CONSTRAINT chk_exercises_goal CHECK (category_goal IN ('Aumentar masa', 'Adelgazar', 'Ganar fuerza', 'Todos'));

-- Resumen de entrenamiento
ALTER TABLE public.workout_logs
    ADD CONSTRAINT chk_workout_logs_days CHECK (days_completed_count >= 1),
    ADD CONSTRAINT chk_workout_logs_minutes CHECK (minutes_trained >= 5 AND minutes_trained <= 360);

-- Hidratación
ALTER TABLE public.daily_water_logs
    ADD CONSTRAINT chk_water_milliliters CHECK (milliliters >= 0 AND milliliters <= 10000);

-- Comidas y Recetas
ALTER TABLE public.meals
    ADD CONSTRAINT chk_meals_category CHECK (meal_category IN ('desayuno', 'almuerzo', 'cena', 'snack')),
    ADD CONSTRAINT chk_meals_calories CHECK (calories >= 50 AND calories <= 3000),
    ADD CONSTRAINT chk_meals_protein CHECK (protein_grams >= 0.0 AND protein_grams <= 300.0),
    ADD CONSTRAINT chk_meals_carbs CHECK (carbs_grams >= 0.0 AND carbs_grams <= 500.0),
    ADD CONSTRAINT chk_meals_fat CHECK (fat_grams >= 0.0 AND fat_grams <= 200.0),
    ADD CONSTRAINT chk_meals_goal CHECK (category_goal IN ('Aumentar masa', 'Adelgazar', 'Ganar fuerza', 'Todos'));

-- Configuración de aforo
ALTER TABLE public.gym_capacity_settings
    ADD CONSTRAINT chk_gym_capacity_singleton CHECK (id = 1),
    ADD CONSTRAINT chk_gym_capacity_max CHECK (max_capacity >= 10 AND max_capacity <= 500),
    ADD CONSTRAINT chk_gym_capacity_occupancy CHECK (current_occupancy_estimate >= 0 AND current_occupancy_estimate <= max_capacity);

-- ----------------------------------------------------------------------------
-- 2. Restricciones de Unicidad para prevenir duplicados diarios
-- ----------------------------------------------------------------------------
ALTER TABLE public.workout_logs
    ADD CONSTRAINT uq_workout_logs_user_date UNIQUE (user_id, workout_date);

ALTER TABLE public.workout_exercise_completions
    ADD CONSTRAINT uq_exercise_completions_user_ex_date UNIQUE (user_id, exercise_id, completion_date);

ALTER TABLE public.daily_water_logs
    ADD CONSTRAINT uq_water_logs_user_date UNIQUE (user_id, log_date);

ALTER TABLE public.daily_meal_completions
    ADD CONSTRAINT uq_meal_completions_user_meal_date UNIQUE (user_id, meal_id, consumption_date);

-- ----------------------------------------------------------------------------
-- 3. Índices B-Tree para optimización de consultas
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_body_compositions_user_date ON public.body_compositions(user_id, logged_date DESC);
CREATE INDEX IF NOT EXISTS idx_exercises_filter ON public.exercises(category_gender, category_goal, is_system);
CREATE INDEX IF NOT EXISTS idx_exercises_created_by ON public.exercises(created_by);
CREATE INDEX IF NOT EXISTS idx_workout_logs_user_date ON public.workout_logs(user_id, workout_date DESC);
CREATE INDEX IF NOT EXISTS idx_exercise_completions_user_date ON public.workout_exercise_completions(user_id, completion_date);
CREATE INDEX IF NOT EXISTS idx_water_logs_user_date ON public.daily_water_logs(user_id, log_date);
CREATE INDEX IF NOT EXISTS idx_meals_filter ON public.meals(meal_category, category_goal, is_system);
CREATE INDEX IF NOT EXISTS idx_meals_created_by ON public.meals(created_by);
CREATE INDEX IF NOT EXISTS idx_meal_completions_user_date ON public.daily_meal_completions(user_id, consumption_date);
CREATE INDEX IF NOT EXISTS idx_gym_schedules_user_date ON public.gym_schedules(user_id, schedule_date);
