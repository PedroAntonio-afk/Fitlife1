# 02. Modelo Entidad-Relación — FitLife PostgreSQL en Supabase

## 1. Resumen Estructural del Esquema

El modelo de datos relacional para FitLife consta de **10 tablas principales**:
1. `auth.users`: Tabla interna administrada por Supabase Auth (fuente de identidad).
2. `public.profiles`: Datos antropométricos, de membresía y configuración personal del socio (relación 1:1 con `auth.users`).
3. `public.body_compositions`: Historial temporal de masa muscular, grasa e IMC (1:N desde `profiles`).
4. `public.exercises`: Catálogo de ejercicios (del sistema OMS y personalizados por socio).
5. `public.workout_logs`: Resumen de entrenamientos diarios completados (1:N desde `profiles`).
6. `public.workout_exercise_completions`: Tabla intermedia que registra la realización de ejercicios individuales por fecha (N:M entre `profiles` y `exercises`).
7. `public.daily_water_logs`: Registro diario de consumo de agua en mililitros (1:N desde `profiles`).
8. `public.meals`: Catálogo de comidas y recetas saludables (del sistema OMS y personalizadas).
9. `public.daily_meal_completions`: Registro de alimentos marcados como consumidos (N:M entre `profiles` y `meals`).
10. `public.gym_schedules`: Reservas de horarios y días planificados de entrenamiento (1:N desde `profiles`).
11. `public.gym_capacity_settings`: Configuración central de capacidad y aforo del gimnasio (tabla global administrativa).

---

## 2. Diagrama Entidad-Relación (Mermaid)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "identifica (1:1)"
    PROFILES ||--o{ BODY_COMPOSITIONS : "registra historial (1:N)"
    PROFILES ||--o{ WORKOUT_LOGS : "finaliza sesion diaria (1:N)"
    PROFILES ||--o{ WORKOUT_EXERCISE_COMPLETIONS : "marca ejercicio (1:N)"
    EXERCISES ||--o{ WORKOUT_EXERCISE_COMPLETIONS : "es completado en (1:N)"
    PROFILES ||--o{ DAILY_WATER_LOGS : "registra agua (1:N)"
    PROFILES ||--o{ EXERCISES : "crea personalizados (1:N)"
    PROFILES ||--o{ MEALS : "crea recetas (1:N)"
    PROFILES ||--o{ DAILY_MEAL_COMPLETIONS : "consume comida (1:N)"
    MEALS ||--o{ DAILY_MEAL_COMPLETIONS : "es consumida en (1:N)"
    PROFILES ||--o{ GYM_SCHEDULES : "aparta horario (1:N)"

    AUTH_USERS {
        uuid id PK
        string email UK
        timestamp created_at
    }

    PROFILES {
        uuid id PK,FK "auth.users.id"
        string full_name
        integer age
        numeric weight_kg
        numeric height_cm
        string gender
        string pronouns
        string fitness_goal
        string membership_tier
        string membership_status
        string avatar_url
        string theme_preference
        string role
        timestamp updated_at
    }

    BODY_COMPOSITIONS {
        uuid id PK
        uuid user_id FK "profiles.id"
        numeric muscle_kg
        numeric fat_percentage
        numeric bmi
        string focus
        date logged_date
        timestamp created_at
    }

    EXERCISES {
        uuid id PK
        uuid created_by FK "profiles.id (NULL si es OMS)"
        string code
        string title
        string target_muscle
        integer sets
        string reps
        integer rest_seconds
        text instructions
        string image_url
        boolean is_superset
        string superset_note
        string category_gender
        string category_goal
        boolean is_system
        timestamp created_at
    }

    WORKOUT_LOGS {
        uuid id PK
        uuid user_id FK "profiles.id"
        date workout_date
        integer days_completed_count
        integer minutes_trained
        text notes
        timestamp completed_at
    }

    WORKOUT_EXERCISE_COMPLETIONS {
        uuid id PK
        uuid user_id FK "profiles.id"
        uuid exercise_id FK "exercises.id"
        date completion_date
        timestamp completed_at
    }

    DAILY_WATER_LOGS {
        uuid id PK
        uuid user_id FK "profiles.id"
        date log_date
        integer milliliters
        timestamp updated_at
    }

    MEALS {
        uuid id PK
        uuid created_by FK "profiles.id (NULL si es OMS)"
        string title
        string subtitle
        string meal_time
        string meal_category
        integer calories
        numeric protein_grams
        numeric carbs_grams
        numeric fat_grams
        string image_url
        text[] ingredients
        text[] instructions
        boolean is_custom
        string category_goal
        timestamp created_at
    }

    DAILY_MEAL_COMPLETIONS {
        uuid id PK
        uuid user_id FK "profiles.id"
        uuid meal_id FK "meals.id"
        date consumption_date
        timestamp consumed_at
    }

    GYM_SCHEDULES {
        uuid id PK
        uuid user_id FK "profiles.id"
        date schedule_date
        string schedule_time
        string routine_focus
        text notes
        timestamp created_at
    }

    GYM_CAPACITY_SETTINGS {
        integer id PK
        integer max_capacity
        integer current_occupancy_estimate
        string opening_hours
        timestamp updated_at
    }
```

---

## 3. Justificación de Cardinalidades y Normalización

### 3.1. Relación 1:1 entre `auth.users` y `public.profiles`
* **Motivo:** Supabase Auth gestiona el ciclo de vida de credenciales (passwords, tokens, refresh tokens, confirmación de correo) en un esquema protegido `auth`.
* La tabla `public.profiles` extiende la información personal y deportiva del socio en el esquema público de la aplicación, utilizando exactamente el mismo `UUID` como clave primaria y foránea (`ON DELETE CASCADE`).

### 3.2. Historial de Composición Física (`profiles` a `body_compositions`, 1:N)
* **Motivo:** En lugar de sobreescribir la masa muscular y grasa en el perfil, almacenar cada evaluación con fecha permite graficar la evolución del socio a lo largo del tiempo (tercera forma normal 3FN).

### 3.3. Manejo Híbrido de Ejercicios y Recetas (Catálogo Sistema vs Usuario)
* **Motivo:** Los ejercicios oficiales y recetas de la OMS tienen `created_by = NULL` y `is_system = TRUE`, disponibles como catálogo común.
* Cuando un usuario crea un ejercicio o receta propia, se asigna `created_by = auth.uid()` y `is_system = FALSE`. Esto evita duplicar tablas para ejercicios del sistema y ejercicios personales, manteniendo integridad en una sola entidad.

### 3.4. Tablas Intermedias de Completitud Diaria (`workout_exercise_completions` y `daily_meal_completions`)
* Resuelven la relación muchos a muchos (N:M). Un usuario puede completar múltiples ejercicios en una fecha, y un ejercicio puede ser completado por múltiples usuarios en distintas fechas.
* Cuentan con restricciones `UNIQUE` por `(user_id, exercise_id, completion_date)` y `(user_id, meal_id, consumption_date)` para impedir registros duplicados en el mismo día.
