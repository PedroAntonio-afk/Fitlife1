# 06. Plan de Pruebas Funcionales y de Seguridad — FitLife

Este documento define la metodología, escenarios, procedimientos y resultados esperados para verificar la base de datos una vez que el profesor autorice el despliegue.

> ⚠️ **Restricción de Trabajo:** Ninguna de estas pruebas debe ejecutarse en el entorno remoto o local hasta recibir la aprobación expresa del profesor.

---

## 1. Matriz de Casos de Prueba

| ID | Área / Categoría | Descripción del Escenario | Procedimiento / Datos de Entrada | Resultado Esperado |
|---|---|---|---|---|
| **CP-01** | Integridad Estructural | Creación de esquemas y tablas con tipos exactos. | Ejecutar script de verificación de tablas en `information_schema.tables`. | Las 10 tablas públicas existen y tienen sus tipos correctos. |
| **CP-02** | Restricción CHECK | Rechazo de peso corporal fuera de rango biológico. | Intentar insertar en `profiles` con `weight_kg = 25.0` o `weight_kg = 1000.0`. | **Error de PostgreSQL:** `violates check constraint "profiles_weight_kg_check"`. Registro rechazado. |
| **CP-03** | Restricción CHECK | Rechazo de edad biológica inválida. | Intentar insertar en `profiles` con `age = 10` o `age = 120`. | **Error de PostgreSQL:** `violates check constraint "profiles_age_check"`. |
| **CP-04** | Restricción CHECK | Rechazo de calorías absurdas en comidas. | Intentar insertar en `meals` con `calories = -50` o `calories = 5000`. | **Error de PostgreSQL:** `violates check constraint "meals_calories_check"`. |
| **CP-05** | Restricción UNIQUE | Prevención de duplicación en entrenamiento diario. | Usuario A registra dos entrenamientos en la misma fecha (`workout_date = CURRENT_DATE`). | Primer insert exitoso; segundo insert **falla por violación de unicidad** en `(user_id, workout_date)`. |
| **CP-06** | Restricción UNIQUE | Unicidad en consumo de agua por fecha. | Usuario A intenta insertar dos filas en `daily_water_logs` para el mismo día. | **Violación de unicidad** `(user_id, log_date)`. Obliga a usar `UPDATE` o `UPSERT`. |
| **CP-07** | Acción Referencial | Bloqueo al intentar borrar ejercicio con historial (`RESTRICT`). | Intentar borrar un ejercicio referenciado en `workout_exercise_completions`. | **Error de PostgreSQL:** La FK bloquea el borrado (`RESTRICT`), protegiendo el historial. |
| **CP-08** | Acción Referencial | Cascada en borrado de socio (`CASCADE`). | Eliminar cuenta en `auth.users`. | Se eliminan automáticamente su perfil, bitácoras de agua, entrenamientos y evaluaciones. |
| **CP-09** | Seguridad RLS | Aislamiento de evaluaciones entre usuarios. | Usuario A intenta consultar `body_compositions` de Usuario B vía API Supabase. | La consulta devuelve **0 filas** (vacío). Acceso bloqueado por RLS. |
| **CP-10** | Seguridad RLS | Prevención de suplantación de identidad en inserciones. | Usuario A intenta insertar un registro en `gym_schedules` con `user_id = Usuario B`. | **Error RLS:** La política `WITH CHECK (auth.uid() = user_id)` rechaza la operación. |
| **CP-11** | Seguridad RLS | Prevención de auto-elevación a rol `admin`. | Usuario A intenta ejecutar `UPDATE profiles SET role = 'admin' WHERE id = auth.uid()`. | La operación es rechazada o el trigger anula el cambio de rol. El usuario sigue siendo `socio`. |
| **CP-12** | Acceso Anónimo | Protección de bitácoras privadas ante no autenticados. | Cliente anónimo (`anon`) intenta consultar `profiles` o `workout_logs`. | La consulta devuelve **0 filas** o denegado por permisos de API. |
| **CP-13** | Acceso Anónimo | Lectura permitida de aforo del gimnasio. | Cliente anónimo (`anon`) consulta `gym_capacity_settings`. | Retorna exitosamente `max_capacity = 80` y la estimación de aforo en vivo. |

---

## 2. Configuración de Identidades para Pruebas

Para las pruebas de aislamiento y RLS, se definen tres identidades de prueba:

1. **Usuario A (Socio Regular):**
   * Correo: `socio.alex@fitlife-test.com`
   * Rol: `socio`
   * Membresía: `Pro`
2. **Usuario B (Socio Regular):**
   * Correo: `socia.maria@fitlife-test.com`
   * Rol: `socio`
   * Membresía: `Básico`
3. **Usuario C (Administrador / Staff):**
   * Correo: `admin.carlos@fitlife-test.com`
   * Rol: `admin`
   * Membresía: `Pro`
4. **Cliente Anónimo:**
   * Token anon público sin sesión activa (`auth.uid() IS NULL`).
