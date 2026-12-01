# 03. Diccionario de Datos — FitLife PostgreSQL

Este diccionario describe exhaustivamente las tablas, columnas, tipos de datos PostgreSQL, nulabilidad, valores por defecto, claves primarias (PK), foráneas (FK), restricciones (`CHECK`, `UNIQUE`) y ejemplos válidos del sistema FitLife.

---

## 1. Tabla: `public.profiles`
* **Propósito:** Almacena los datos personales, antropométricos, membresía y preferencias del socio en FitLife.
* **Llave Primaria:** `id` (`UUID` referenciado a `auth.users.id`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `UUID` | NO | — | PK, FK | Ref `auth.users(id)` ON DELETE CASCADE | Identificador único del socio, sincronizado con Supabase Auth. | `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11` |
| `full_name` | `VARCHAR(120)` | NO | — | — | Longitud min 2 caracteres | Nombre completo del usuario. | `Alex Martínez` |
| `age` | `SMALLINT` | NO | `28` | — | `CHECK (age >= 14 AND age <= 99)` | Edad biológica en años cumplidos. | `28` |
| `weight_kg` | `NUMERIC(5,2)` | NO | `75.00` | — | `CHECK (weight_kg >= 30.00 AND weight_kg <= 350.00)` | Peso corporal del usuario en kilogramos. | `75.50` |
| `height_cm` | `NUMERIC(5,2)` | NO | `178.00` | — | `CHECK (height_cm >= 100.00 AND height_cm <= 250.00)` | Estatura del usuario en centímetros. | `178.00` |
| `gender` | `VARCHAR(20)` | NO | `'Hombre'` | — | `CHECK (gender IN ('Hombre', 'Mujer', 'Otro'))` | Sexo biológico para fórmulas antropométricas OMS. | `'Hombre'` |
| `pronouns` | `VARCHAR(30)` | SÍ | `'Él'` | — | — | Pronombres de identidad preferidos. | `'Él'`, `'Ella'`, `'Elle'` |
| `fitness_goal` | `VARCHAR(30)` | NO | `'Aumentar masa'` | — | `CHECK (fitness_goal IN ('Aumentar masa', 'Adelgazar', 'Ganar fuerza'))` | Objetivo físico principal seleccionado en la app. | `'Aumentar masa'` |
| `membership_tier` | `VARCHAR(20)` | NO | `'Básico'` | — | `CHECK (membership_tier IN ('Básico', 'Intermedio', 'Pro'))` | Nivel de paquete de membresía actual. | `'Pro'` |
| `membership_status` | `VARCHAR(20)` | NO | `'activo'` | — | `CHECK (membership_status IN ('activo', 'vencido', 'pendiente_pago'))` | Estado administrativo del pase en el torniquete. | `'activo'` |
| `avatar_url` | `TEXT` | SÍ | `NULL` | — | — | Ruta o URI de la fotografía de perfil para el QR. | `'avatars/a0ee.../avatar.jpg'` |
| `theme_preference` | `VARCHAR(10)` | NO | `'dark'` | — | `CHECK (theme_preference IN ('dark', 'light'))` | Preferencia de tema visual (oscuro o claro). | `'dark'` |
| `role` | `VARCHAR(20)` | NO | `'socio'` | — | `CHECK (role IN ('socio', 'entrenador', 'admin'))` | Rol en el sistema. Protegido contra auto-elevación por RLS. | `'socio'` |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Fecha y hora de creación del registro. | `2026-11-28 10:30:00+00` |
| `updated_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Fecha y hora de última modificación. | `2026-11-28 12:45:00+00` |

---

## 2. Tabla: `public.body_compositions`
* **Propósito:** Historial evolutivo de evaluaciones de masa muscular, porcentaje de grasa corporal e IMC del socio.
* **Llave Primaria:** `id` (`UUID DEFAULT gen_random_uuid()`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `UUID` | NO | `gen_random_uuid()` | PK | — | Identificador único de la evaluación física. | `c72b83a1-4567-4890-bcde-1234567890ab` |
| `user_id` | `UUID` | NO | — | FK | Ref `profiles(id)` ON DELETE CASCADE | Socio al que pertenece la evaluación. | `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11` |
| `muscle_kg` | `NUMERIC(4,1)` | NO | — | — | `CHECK (muscle_kg >= 10.0 AND muscle_kg <= 150.0)` | Masa muscular magra estimada en kilogramos. | `36.5` |
| `fat_percentage` | `NUMERIC(4,1)` | NO | — | — | `CHECK (fat_percentage >= 3.0 AND fat_percentage <= 65.0)` | Porcentaje de grasa corporal estimado (Deurenberg). | `16.8` |
| `bmi` | `NUMERIC(4,1)` | NO | — | — | `CHECK (bmi >= 10.0 AND bmi <= 70.0)` | Índice de Masa Corporal (kg/m²). | `23.8` |
| `focus` | `VARCHAR(20)` | NO | `'Músculo'` | — | `CHECK (focus IN ('Músculo', 'Grasa', 'Recomposición'))` | Enfoque de entrenamiento priorizado por el socio. | `'Músculo'` |
| `logged_date` | `DATE` | NO | `CURRENT_DATE` | — | — | Fecha en que se capturó la medición corporal. | `'2026-11-28'` |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Timestamp exacto de inserción. | `2026-11-28 18:20:00+00` |

---

## 3. Tabla: `public.exercises`
* **Propósito:** Catálogo unificado de ejercicios físicos recomendados por la OMS y ejercicios personalizados creados por los socios.
* **Llave Primaria:** `id` (`UUID DEFAULT gen_random_uuid()`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `UUID` | NO | `gen_random_uuid()` | PK | — | Identificador único del ejercicio. | `e1a2b3c4-d5e6-4789-9abc-0123456789ab` |
| `created_by` | `UUID` | SÍ | `NULL` | FK | Ref `profiles(id)` ON DELETE CASCADE | Creador del ejercicio (NULL si es oficial del sistema). | `NULL` (OMS) o UUID socio |
| `code` | `VARCHAR(50)` | NO | — | — | — | Código descriptivo del bloque (ej. '01 / PECHO'). | `'01 / PECHO · FUERZA'` |
| `title` | `VARCHAR(120)` | NO | — | — | — | Nombre del ejercicio físico. | `'Press de banca plano con barra'` |
| `target_muscle` | `VARCHAR(100)` | NO | — | — | — | Grupo muscular primario y secundario trabajado. | `'Pectoral mayor y tríceps'` |
| `sets` | `SMALLINT` | NO | `4` | — | `CHECK (sets >= 1 AND sets <= 20)` | Cantidad de series recomendadas. | `4` |
| `reps` | `VARCHAR(50)` | NO | `'10 - 12 reps'` | — | — | Repeticiones o tiempo por serie. | `'8 - 10 reps'`, `'45 seg'` |
| `rest_seconds` | `SMALLINT` | NO | `60` | — | `CHECK (rest_seconds >= 15 AND rest_seconds <= 300)` | Segundos de pausa entre series para el temporizador. | `90` |
| `instructions` | `TEXT` | NO | — | — | — | Guía de técnica biomecánica adecuada. | `'Baja la barra de forma controlada...'` |
| `image_url` | `TEXT` | NO | — | — | — | Fotografía real demostrativa de la técnica. | `'https://images.unsplash.com/...'` |
| `is_superset` | `BOOLEAN` | NO | `false` | — | — | Indica si forma parte de un bloque superset. | `false` o `true` |
| `superset_note` | `TEXT` | SÍ | `NULL` | — | — | Detalle del ejercicio combinado en el superset. | `'Combinado con fondos en paralelas'` |
| `category_gender` | `VARCHAR(20)` | NO | `'Todos'` | — | `CHECK (category_gender IN ('Hombre', 'Mujer', 'Otro', 'Todos'))` | Filtro de recomendación según sexo biológico. | `'Hombre'`, `'Todos'` |
| `category_goal` | `VARCHAR(30)` | NO | `'Todos'` | — | `CHECK (category_goal IN ('Aumentar masa', 'Adelgazar', 'Ganar fuerza', 'Todos'))` | Filtro de objetivo deportivo según OMS. | `'Aumentar masa'`, `'Todos'` |
| `is_system` | `BOOLEAN` | NO | `false` | — | — | Verdadero si es parte del catálogo oficial del gimnasio. | `true` |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Timestamp de creación. | `2026-11-28 09:00:00+00` |

---

## 4. Tabla: `public.workout_logs`
* **Propósito:** Registro diario de finalización de entrenamiento para evitar duplicados en la misma fecha y llevar el progreso semanal.
* **Llave Primaria:** `id` (`UUID DEFAULT gen_random_uuid()`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `UUID` | NO | `gen_random_uuid()` | PK | — | Identificador del registro diario. | `f8901234-5678-4901-bcde-abcdef012345` |
| `user_id` | `UUID` | NO | — | FK | Ref `profiles(id)` ON DELETE CASCADE | Socio que completó la sesión. | `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11` |
| `workout_date` | `DATE` | NO | `CURRENT_DATE` | — | `UNIQUE (user_id, workout_date)` | Fecha del entrenamiento (garantiza unicidad por día). | `'2026-11-28'` |
| `days_completed_count` | `SMALLINT` | NO | `1` | — | `CHECK (days_completed_count >= 1)` | Conteo acumulado de sesiones semanales. | `3` |
| `minutes_trained` | `SMALLINT` | NO | `45` | — | `CHECK (minutes_trained >= 5 AND minutes_trained <= 360)` | Minutos totales entrenados en la sesión. | `45` |
| `notes` | `TEXT` | SÍ | `NULL` | — | — | Observaciones personales sobre el esfuerzo. | `'Excelente bombeo en press de banca'` |
| `completed_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Momento exacto de finalización. | `2026-11-28 19:30:00+00` |

---

## 5. Tabla: `public.workout_exercise_completions`
* **Propósito:** Tabla intermedia que guarda individualmente qué ejercicios marcó el socio como realizados en un día dado.
* **Llave Primaria:** `id` (`UUID DEFAULT gen_random_uuid()`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `UUID` | NO | `gen_random_uuid()` | PK | — | Identificador único de ejercicio completado. | `d4e5f6a1-b2c3-4d4e-9f0a-1b2c3d4e5f6a` |
| `user_id` | `UUID` | NO | — | FK | Ref `profiles(id)` ON DELETE CASCADE | Socio que completó el ejercicio. | `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11` |
| `exercise_id` | `UUID` | NO | — | FK | Ref `exercises(id)` ON DELETE CASCADE | Ejercicio completado. | `e1a2b3c4-d5e6-4789-9abc-0123456789ab` |
| `completion_date` | `DATE` | NO | `CURRENT_DATE` | — | `UNIQUE (user_id, exercise_id, completion_date)` | Fecha de completitud para evitar duplicados. | `'2026-11-28'` |
| `completed_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Timestamp exacto del marcado. | `2026-11-28 19:15:00+00` |

---

## 6. Tabla: `public.daily_water_logs`
* **Propósito:** Registro de consumo de agua por socio y fecha, sumando incrementos limpios de 250 ml.
* **Llave Primaria:** `id` (`UUID DEFAULT gen_random_uuid()`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `UUID` | NO | `gen_random_uuid()` | PK | — | Identificador del registro diario de agua. | `b1c2d3e4-f5a6-4789-8901-abcdef012345` |
| `user_id` | `UUID` | NO | — | FK | Ref `profiles(id)` ON DELETE CASCADE | Socio asociado al registro. | `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11` |
| `log_date` | `DATE` | NO | `CURRENT_DATE` | — | `UNIQUE (user_id, log_date)` | Fecha de ingesta de agua. | `'2026-11-28'` |
| `milliliters` | `INTEGER` | NO | `0` | — | `CHECK (milliliters >= 0 AND milliliters <= 10000)` | Cantidad acumulada de agua en mililitros. | `1750` |
| `updated_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Última vez que se sumaron 250 ml. | `2026-11-28 15:40:00+00` |

---

## 7. Tabla: `public.meals`
* **Propósito:** Catálogo de comidas saludables con desglose de macronutrientes (proteínas, carbohidratos, grasas) y recetas.
* **Llave Primaria:** `id` (`UUID DEFAULT gen_random_uuid()`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `UUID` | NO | `gen_random_uuid()` | PK | — | Identificador único de la receta/comida. | `m1n2o3p4-q5r6-4789-9abc-0123456789ab` |
| `created_by` | `UUID` | SÍ | `NULL` | FK | Ref `profiles(id)` ON DELETE CASCADE | Usuario autor (NULL si es oficial del sistema). | `NULL` (OMS) o UUID socio |
| `title` | `VARCHAR(120)` | NO | — | — | — | Título del platillo o receta. | `'Bowl de avena proteica con frutos rojos'` |
| `subtitle` | `VARCHAR(180)` | NO | — | — | — | Descripción corta o resumen nutricional. | `'Desayuno rico en fibra y energía sostenida'` |
| `meal_time` | `VARCHAR(20)` | NO | `'08:30'` | — | — | Hora recomendada o habitual de ingesta. | `'08:30'`, `'14:00'` |
| `meal_category` | `VARCHAR(20)` | NO | `'desayuno'` | — | `CHECK (meal_category IN ('desayuno', 'almuerzo', 'cena', 'snack'))` | Clasificación del tiempo de comida. | `'desayuno'` |
| `calories` | `INTEGER` | NO | — | — | `CHECK (calories >= 50 AND calories <= 3000)` | Aporte calórico total en kilocalorías (kcal). | `490` |
| `protein_grams` | `NUMERIC(5,1)` | NO | — | — | `CHECK (protein_grams >= 0.0 AND protein_grams <= 300.0)` | Contenido de proteínas en gramos. | `26.0` |
| `carbs_grams` | `NUMERIC(5,1)` | NO | — | — | `CHECK (carbs_grams >= 0.0 AND carbs_grams <= 500.0)` | Contenido de carbohidratos en gramos. | `52.0` |
| `fat_grams` | `NUMERIC(5,1)` | NO | — | — | `CHECK (fat_grams >= 0.0 AND fat_grams <= 200.0)` | Contenido de grasas saludables en gramos. | `16.0` |
| `image_url` | `TEXT` | NO | — | — | — | Fotografía real del platillo (URL de Unsplash o Storage). | `'https://images.unsplash.com/...'` |
| `ingredients` | `TEXT[]` | NO | `'{}'` | — | — | Lista ordenada de ingredientes y cantidades. | `ARRAY['80g de avena', '1 scoop proteina']` |
| `instructions` | `TEXT[]` | NO | `'{}'` | — | — | Pasos de cocción y montaje. | `ARRAY['Cocinar a fuego lento', 'Servir']` |
| `is_custom` | `BOOLEAN` | NO | `false` | — | — | Indica si fue agregada manualmente por un socio. | `false` |
| `category_goal` | `VARCHAR(30)` | NO | `'Todos'` | — | `CHECK (category_goal IN ('Aumentar masa', 'Adelgazar', 'Ganar fuerza', 'Todos'))` | Adaptación al objetivo deportivo OMS. | `'Aumentar masa'` |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Fecha y hora de creación. | `2026-11-28 08:00:00+00` |

---

## 8. Tabla: `public.daily_meal_completions`
* **Propósito:** Registra cuándo un socio pulsa *"✓ Ya consumí esta comida"* para calcular los macros consumidos del día.
* **Llave Primaria:** `id` (`UUID DEFAULT gen_random_uuid()`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `UUID` | NO | `gen_random_uuid()` | PK | — | Identificador de comida consumida. | `c1d2e3f4-a5b6-4789-8901-123456789abc` |
| `user_id` | `UUID` | NO | — | FK | Ref `profiles(id)` ON DELETE CASCADE | Socio que consumió el platillo. | `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11` |
| `meal_id` | `UUID` | NO | — | FK | Ref `meals(id)` ON DELETE CASCADE | Comida/receta consumida. | `m1n2o3p4-q5r6-4789-9abc-0123456789ab` |
| `consumption_date` | `DATE` | NO | `CURRENT_DATE` | — | `UNIQUE (user_id, meal_id, consumption_date)` | Fecha del consumo para evitar duplicación. | `'2026-11-28'` |
| `consumed_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Momento en que se registró. | `2026-11-28 09:10:00+00` |

---

## 9. Tabla: `public.gym_schedules`
* **Propósito:** Almacena los horarios de entrenamiento apartados por los socios en el calendario de la semana.
* **Llave Primaria:** `id` (`UUID DEFAULT gen_random_uuid()`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `UUID` | NO | `gen_random_uuid()` | PK | — | Identificador de la reserva de horario. | `s1t2u3v4-w5x6-4789-8901-abcdefabcdef` |
| `user_id` | `UUID` | NO | — | FK | Ref `profiles(id)` ON DELETE CASCADE | Socio que apartó el horario. | `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11` |
| `schedule_date` | `DATE` | NO | — | — | — | Día para el cual se agendó la sesión. | `'2026-11-30'` |
| `schedule_time` | `VARCHAR(20)` | NO | `'08:00 AM'` | — | — | Hora planeada de llegada a la sala. | `'07:30 AM'` |
| `routine_focus` | `VARCHAR(100)` | NO | — | — | — | Grupo muscular o rutina que planea entrenar. | `'Empuje / Pecho & Tríceps'` |
| `notes` | `TEXT` | SÍ | `NULL` | — | — | Recordatorio o anotación personal del socio. | `'Llevar termo y toalla limpia'` |
| `created_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Timestamp de creación de la reserva. | `2026-11-28 20:00:00+00` |

---

## 10. Tabla: `public.gym_capacity_settings`
* **Propósito:** Tabla de configuración del aforo en tiempo real del gimnasio (capacidad fija de 80 socios).
* **Llave Primaria:** `id` (`INTEGER PRIMARY KEY DEFAULT 1`).

| Columna | Tipo PostgreSQL | Nulo | Default | Clave | Restricciones / Reglas | Descripción | Ejemplo Válido |
|---|---|---|---|---|---|---|---|
| `id` | `INTEGER` | NO | `1` | PK | `CHECK (id = 1)` (Garantiza fila única) | Registro singleton de configuración general. | `1` |
| `max_capacity` | `SMALLINT` | NO | `80` | — | `CHECK (max_capacity >= 10 AND max_capacity <= 500)` | Aforo total máximo permitido por protección civil. | `80` |
| `current_occupancy_estimate` | `SMALLINT` | NO | `48` | — | `CHECK (current_occupancy_estimate >= 0 AND current_occupancy_estimate <= max_capacity)` | Estimación de socios en sala en vivo. | `48` |
| `opening_hours` | `VARCHAR(100)` | NO | `'06:00 - 22:00'` | — | — | Horario oficial de servicio del establecimiento. | `'L-V 06:00 - 22:00, S-D 08:00 - 18:00'` |
| `updated_at` | `TIMESTAMPTZ` | NO | `now()` | — | — | Última actualización del aforo. | `2026-11-28 20:15:00+00` |
