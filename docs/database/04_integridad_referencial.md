# 04. Integridad Referencial y Acciones en Cascada — FitLife

La integridad referencial garantiza que las relaciones entre las entidades se mantengan consistentes y previene la existencia de "registros huérfanos" (por ejemplo, evaluaciones corporales sin un usuario asociado).

A continuación se detalla cada clave foránea (FK), su acción referencial ante eventos de actualización (`ON UPDATE`) o eliminación (`ON DELETE`), y la justificación técnica de negocio.

---

## 1. Matriz de Acciones Referenciales

| Tabla Origen | Columna FK | Tabla Destino | Columna Referenciada | ON DELETE | ON UPDATE | Justificación Técnica de Negocio |
|---|---|---|---|---|---|---|
| `public.profiles` | `id` | `auth.users` | `id` | **CASCADE** | **CASCADE** | **Eliminación Total por Privacidad (GDPR/ARCO):** Si una cuenta es eliminada formalmente en `auth.users`, su perfil personal asociado debe borrarse de inmediato para cumplir con la legislación de protección de datos personales. |
| `public.body_compositions` | `user_id` | `public.profiles` | `id` | **CASCADE** | **CASCADE** | Las evaluaciones físicas pertenecen estrictamente al socio. Si se da de baja al socio, sus mediciones históricas no tienen sentido analítico huérfano. |
| `public.exercises` | `created_by` | `public.profiles` | `id` | **CASCADE** | **CASCADE** | Si un socio creó ejercicios personalizados y decide borrar su cuenta, sus ejercicios privados se retiran. Los ejercicios oficiales tienen `created_by = NULL` y nunca se ven afectados. |
| `public.workout_logs` | `user_id` | `public.profiles` | `id` | **CASCADE** | **CASCADE** | Los resúmenes diarios de entrenamiento pertenecen exclusivamente a la cuenta del socio. |
| `public.workout_exercise_completions` | `user_id` | `public.profiles` | `id` | **CASCADE** | **CASCADE** | El marcado de un ejercicio pertenece al historial del socio; al borrar la cuenta, se limpia su historial. |
| `public.workout_exercise_completions` | `exercise_id` | `public.exercises` | `id` | **RESTRICT** | **CASCADE** | **Protección Antieliminación Accidental:** Si un socio o administrador intenta borrar un ejercicio que ya fue completado y registrado en sesiones anteriores, el sistema **bloquea la eliminación** (`RESTRICT`) para proteger la integridad histórica de las bitácoras de entrenamiento. |
| `public.daily_water_logs` | `user_id` | `public.profiles` | `id` | **CASCADE** | **CASCADE** | La bitácora de consumo de agua es privada y se elimina en cascada con el usuario. |
| `public.meals` | `created_by` | `public.profiles` | `id` | **CASCADE** | **CASCADE** | Aplica exclusivamente a recetas personalizadas creadas por el socio. Las recetas oficiales del catálogo OMS tienen `created_by = NULL` y son inmutables. |
| `public.daily_meal_completions` | `user_id` | `public.profiles` | `id` | **CASCADE** | **CASCADE** | Registros diarios de comida consumida asociados a la cuenta del socio. |
| `public.daily_meal_completions` | `meal_id` | `public.meals` | `id` | **RESTRICT** | **CASCADE** | **Protección de Registro Nutricional:** Impide borrar una receta que ya fue marcada como consumida en el historial del día para no corromper los cálculos calóricos acumulados. |
| `public.gym_schedules` | `user_id` | `public.profiles` | `id` | **CASCADE** | **CASCADE** | Las citas u horarios apartados en el calendario semanal se cancelan y liberan automáticamente al eliminar al socio. |

---

## 2. Prevención de Duplicados mediante Restricciones `UNIQUE`

Para evitar que toques dobles o fallos de conexión creen registros duplicados que alteren estadísticas, el diseño implementa las siguientes restricciones compuestas:

1. **`workout_logs (user_id, workout_date)`:**
   * *Problema que resuelve:* Evita que un socio sume infinitamente días a su racha presionando varias veces *"Completar Entrenamiento de Hoy"*. Solo se permite un registro de sesión por fecha.
2. **`workout_exercise_completions (user_id, exercise_id, completion_date)`:**
   * *Problema que resuelve:* Impide que el mismo ejercicio sea marcado como completado dos veces en el mismo día por el mismo socio.
3. **`daily_water_logs (user_id, log_date)`:**
   * *Problema que resuelve:* Garantiza que cada socio tenga un único registro diario de hidratación, el cual se actualiza sumando 250 ml en lugar de insertar filas redundantes.
4. **`daily_meal_completions (user_id, meal_id, consumption_date)`:**
   * *Problema que resuelve:* Evita sumar dos veces las calorías y macronutrientes de la misma comida en una misma fecha.

---

## 3. Estrategia de Índices para Consultas Frecuentes

Los índices B-Tree optimizan los tiempos de respuesta en la aplicación móvil:

| Nombre del Índice | Tabla | Columnas Indexadas | Justificación y Tipo de Consulta |
|---|---|---|---|
| `idx_profiles_role` | `profiles` | `role` | Acelera verificaciones de roles en políticas RLS y filtros administrativos. |
| `idx_body_comp_user_date` | `body_compositions` | `user_id, logged_date DESC` | Optimiza la recuperación de la última evaluación corporal del socio para la pantalla de perfil. |
| `idx_exercises_category` | `exercises` | `category_gender, category_goal, is_system` | Acelera la carga de rutinas recomendadas al cambiar de género u objetivo deportivo. |
| `idx_workout_logs_user_date` | `workout_logs` | `user_id, workout_date DESC` | Permite verificar en milisegundos si el socio ya entrenó en el día actual (`new Date()`). |
| `idx_water_user_date` | `daily_water_logs` | `user_id, log_date` | Lectura instantánea del progreso de agua del día en la tarjeta de inicio. |
| `idx_meals_category_goal` | `meals` | `meal_category, category_goal, is_system` | Acelera la consulta del menú diario (Desayuno, Almuerzo, Cena) según el objetivo del socio. |
| `idx_schedules_user_date` | `gym_schedules` | `user_id, schedule_date` | Carga fluida del carrusel semanal en la pestaña *Semana*. |
