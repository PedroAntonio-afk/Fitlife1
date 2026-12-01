# 07. Guía de Despliegue y Configuración de Supabase — FitLife

Esta guía explica paso a paso las operaciones que el equipo de estudiantes deberá realizar junto al profesor para la futura puesta en marcha de la base de datos en Supabase.

---

## 1. Creación de Cuenta y Proyecto en Supabase (Paso a Paso)

1. **Ingresar a la plataforma:**
   * Accede a [https://supabase.com](https://supabase.com) y haz clic en **"Start your project"**.
   * Inicia sesión con GitHub o con correo electrónico.
2. **Crear una Organización:**
   * Si es tu primera vez, asigna un nombre a tu organización (ej: `Universidad-Equipo-FitLife`).
3. **Crear el Proyecto Remoto:**
   * Haz clic en **"New Project"**.
   * **Nombre del Proyecto:** `fitlife-gym-db`
   * **Contraseña de la Base de Datos:** Genera una contraseña segura y guárdala en un gestor de contraseñas. *(Nunca la compartas por chat ni la escribas en el código).*
   * **Región:** Selecciona la región geográfica más cercana (ej: `US East (North Virginia)` o `Central US`).
   * **Plan de Precios:** Selecciona **Free Tier** ($0 USD/mes).
   * Haz clic en **"Create new project"** y espera aproximadamente 2 minutos a que PostgreSQL se aprovisione.
4. **Identificar la Referencia del Proyecto (`Project Ref`):**
   * En el panel de control de Supabase, entra a **Project Settings > General**.
   * Copia el **Reference ID** (una cadena alfanumérica de unos 20 caracteres, ej: `abcdefghijklmnopqrst`).

---

## 2. Autenticación y Vinculación con Supabase CLI

En la terminal del proyecto, ejecuta:

```bash
# Paso 1: Iniciar sesión en el CLI (abrirá el navegador para autorizar el token)
npx supabase login

# Paso 2: Listar los proyectos para verificar acceso
npx supabase projects list

# Paso 3: Vincular el repositorio local con el proyecto remoto creado
npx supabase link --project-ref TU_PROJECT_REF_AQUI
```

---

## 3. Estado Actual de las Migraciones (Solo Lectura)

Para comprobar el estado de las migraciones sin aplicar cambios:

```bash
npx supabase migration list
```

---

## 4. Procedimiento de Despliegue Futuro (Únicamente TRAS Aprobación del Profesor)

> 🛑 **ALERTA:** No ejecutes estos comandos hasta que el profesor revise y firme la propuesta.

Cuando el profesor autorice el despliegue:

```bash
# 1. Aplicar las migraciones preparadas en la base de datos remota:
npx supabase db push

# 2. Verificar que las tablas y RLS se crearon correctamente:
npx supabase migration list

# 3. Crear los usuarios de prueba en Supabase Auth mediante script seguro:
bash scripts/database/create_test_users.sh

# 4. Insertar datos de prueba (Seed):
# Mediante el panel de Supabase SQL Editor o Supabase CLI con el archivo supabase/seed.sql
```

---

## 5. Gestión de Variables de Entorno

Una vez desplegada y autorizada la base de datos, para la futura integración con el frontend de la app:
1. Copia `.env.example` como `.env`:
   ```bash
   cp .env.example .env
   ```
2. Obtén las llaves en **Project Settings > API**:
   * `EXPO_PUBLIC_SUPABASE_URL`: URL del proyecto (pública).
   * `EXPO_PUBLIC_SUPABASE_ANON_KEY`: Llave `anon` / `publishable` (segura para apps móviles gracias a las políticas RLS).
3. **NUNCA** coloques la `service_role key` en la aplicación móvil, ya que omitiría las reglas de seguridad RLS.
