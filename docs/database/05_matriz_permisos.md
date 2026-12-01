# 05. Matriz de Permisos y Row Level Security (RLS) — FitLife

Supabase expone directamente las tablas de PostgreSQL a través de PostgREST. Por ello, la seguridad **no debe delegarse al frontend**. La protección de datos se implementa en el motor de base de datos activando **Row Level Security (RLS)** en todas las tablas y definiendo políticas explícitas (`USING` y `WITH CHECK`).

---

## 1. Principio de Mínimo Privilegio y Prevención de Riesgos

1. **Aislamiento Total de Socios:** Ningún usuario puede leer, modificar o borrar información privada de otro usuario (evaluaciones de grasa, hidratación, horarios apartados o comidas consumidas).
2. **Prevención de Suplantación de Identidad:** En operaciones de inserción y actualización, la política exige `WITH CHECK (auth.uid() = user_id)`. Es imposible insertar registros a nombre de otro socio.
3. **Protección Antielevación de Privilegios:**
   * La columna `role` en `public.profiles` no puede ser modificada por el propio usuario.
   * La política de actualización en `profiles` prohíbe explícitamente alterar el campo `role` mediante una función con `SECURITY DEFINER` o triggers de protección.
4. **Acceso Anónimo Estrictamente Limitado:**
   * El rol `anon` solo puede consultar los ajustes generales de aforo del gimnasio (`gym_capacity_settings`) para verificar el estado de la sala antes de iniciar sesión. No tiene acceso a datos de socios ni a sus bitácoras.

---

## 2. Matriz de Permisos por Tabla, Rol y Operación

| Tabla | Rol / Usuario | SELECT | INSERT | UPDATE | DELETE | Explicación en Lenguaje Sencillo |
|---|---|:---:|:---:|:---:|:---:|---|
| **`profiles`** | `anon` | ❌ | ❌ | ❌ | ❌ | Los visitantes no pueden ver perfiles de usuarios. |
| | `authenticated` (propio) | ✅ | ✅ | ✅* | ❌ | El socio puede ver y actualizar sus datos personales (nombre, peso, tema). *No puede auto-asignarse rol de admin. |
| | `authenticated` (ajeno) | ❌ | ❌ | ❌ | ❌ | Prohibido consultar perfiles de otros socios. |
| | `admin` | ✅ | ✅ | ✅ | ✅ | El administrador puede gestionar socios y validar membresías en caja. |
| **`body_compositions`** | `authenticated` | Solo propias | Solo propias | Solo propias | Solo propias | Las mediciones de masa muscular e IMC son privadas del socio (`user_id = auth.uid()`). |
| **`exercises`** | `anon` | ❌ | ❌ | ❌ | ❌ | Sin acceso sin iniciar sesión. |
| | `authenticated` | Sistema + Propios | Solo propios | Solo propios | Solo propios | Puede consultar el catálogo OMS (`is_system = true`) y gestionar sus ejercicios propios (`created_by = auth.uid()`). |
| | `admin` | Todos | Todos | Todos | Todos | Administra el catálogo oficial de la OMS. |
| **`workout_logs`** | `authenticated` | Solo propias | Solo propias | Solo propias | Solo propias | Registro diario privado de racha de entrenamiento. |
| **`workout_exercise_completions`** | `authenticated` | Solo propias | Solo propias | Solo propias | Solo propias | Marcado privado de ejercicios realizados. |
| **`daily_water_logs`** | `authenticated` | Solo propias | Solo propias | Solo propias | Solo propias | Bitácora privada de vasos de agua tomados. |
| **`meals`** | `authenticated` | Sistema + Propias | Solo propias | Solo propias | Solo propias | Ve recetas recomendadas OMS y gestiona sus platillos personales creados. |
| | `admin` | Todas | Todas | Todas | Todas | Administra el catálogo oficial de nutrición OMS. |
| **`daily_meal_completions`** | `authenticated` | Solo propias | Solo propias | Solo propias | Solo propias | Marcado privado de alimentos ya consumidos. |
| **`gym_schedules`** | `authenticated` | Solo propios | Solo propios | Solo propios | Solo propios | Citas u horarios apartados personales en la semana. |
| | `admin` / `entrenador` | Todos | ❌ | ❌ | ❌ | El staff del gimnasio puede consultar el listado de reservas para organizar la sala. |
| **`gym_capacity_settings`** | `anon` / `authenticated` | ✅ (Todos) | ❌ | ❌ | ❌ | Lectura pública del porcentaje de aforo y horario del gimnasio. |
| | `admin` | ✅ | ✅ | ✅ | ❌ | Modificación del aforo máximo y cupo en vivo. |

---

## 3. Políticas de Supabase Storage (Imágenes y Documentos)

### 3.1. Bucket: `avatars`
* **Visibilidad:** Público para lectura (`public = true`), permitiendo que el componente de credencial QR cargue la foto de perfil en el torniquete.
* **Política de Carga (`INSERT`):**
  ```sql
  (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1])
  ```
  *Explicación:* El socio únicamente puede subir imágenes dentro de la subcarpeta que lleva su propio `UUID` (`avatars/<user_id>/avatar.jpg`).
* **Política de Actualización y Eliminación (`UPDATE`, `DELETE`):**
  * Restringida al propietario del archivo (`auth.uid()::text = (storage.foldername(name))[1]`).

### 3.2. Bucket: `meal-photos`
* **Visibilidad:** Privado para lectura (`public = false`), accesible solo por usuarios autenticados mediante URLs firmadas o políticas de lectura.
* **Política de Carga (`INSERT`):**
  * Solo usuarios autenticados pueden subir fotos de sus platillos saludables dentro de su carpeta de usuario (`meal-photos/<user_id>/comida_123.jpg`).
