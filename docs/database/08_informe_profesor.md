# INFORME TÉCNICO Y PROPUESTA DE ARQUITECTURA DE BASE DE DATOS
## Sistema Integral de Gestión Deportiva y Nutricional: FitLife / Mi Gimnasio Pro
**Asignatura:** Desarrollo de Aplicaciones Móviles  
**Nivel Académico:** Proyecto Integrador de Cierre de Carrera  
**Equipo de Desarrollo:** Estudiantes de Desarrollo Móvil & Diseño Gráfico  
**Fecha de Presentación:** Noviembre de 2026  
**Estado del Documento:** `PREPARADO PENDIENTE DE EJECUCIÓN` / `REQUIERE APROBACIÓN DEL PROFESOR`  

---

## 1. RESUMEN EJECUTIVO

### 1.1 Contexto del Proyecto
El proyecto **FitLife (Mi Gimnasio Pro)** es una aplicación móvil desarrollada sobre el ecosistema **React Native (Expo SDK 54 / Expo Router)**. La aplicación se encuentra en un **90 % de avance funcional (MVP)** y cubre los siguientes módulos operativos:
1. **Perfil y Gestión de Socios:** Control de membresías (BASIC, PRO, BLACK), cálculo de fecha de registro, avatar fotográfico (cámara y galería con `expo-image-picker`), edad, género (Hombre, Mujer, Otro) y objetivos de salud.
2. **Entrenamiento Diario y Progreso Semanal:** Rutina diaria estructurada de 5 ejercicios diferenciados por género y meta según estándares de la OMS, temporizadores de descanso, control de series/repeticiones, registro único diario para evitar sumatorias infinitas y barra de progreso semanal persistente.
3. **Composición Corporal y Salud:** Seguimiento métrico de peso (con restricciones lógicas de 30 kg a 350 kg para evitar desbordes visuales o numéricos), altura, cálculo de IMC, estimación de grasa corporal y masa muscular.
4. **Nutrición e Hidratación:** Catálogo de recetas OMS, desglose de macronutrientes, registro de comidas del día y contador interactivo de vasos de agua (250 ml por vaso).
5. **Control de Acceso y Aforo en Tiempo Real:** Generación de credencial digital QR dinámica y simulación de ocupación de sala (capacidad máxima de 80 personas, cálculo porcentual y umbrales de alerta visual).

### 1.2 Objetivo de la Propuesta de Base de Datos
Transicionar el almacenamiento actual (basado en `AsyncStorage` local) hacia una infraestructura de base de datos relacional en la nube usando **PostgreSQL administrado a través de Supabase**. Esta arquitectura garantiza:
- **Centralización y Persistencia Real:** Respaldo en la nube sin pérdida de información al reinstalar la aplicación.
- **Seguridad Robusta en Clientes Móviles:** Implementación estricta de **Row Level Security (RLS)** para asegurar que ningún usuario pueda leer ni modificar datos ajenos, ni manipular su nivel de suscripción o privilegios de administrador.
- **Integridad y Calidad de Datos:** Normalización en **Tercera Forma Normal (3FN)** con restricciones estrictas de tipo de datos (`CHECK`), integridad referencial (`ON DELETE RESTRICT / CASCADE`) e índices `B-Tree` para consultas de alto rendimiento.
- **Preparación sin Riesgo:** Todo el diseño, migraciones SQL, datos semilla y pruebas han sido preparados meticulosamente. **Ninguna migración ni inserción se ejecutará en la base de datos hasta que el profesor emita su aprobación formal.**

---

## 2. ARQUITECTURA DE DATOS Y MODELO RELACIONAL (3FN)

### 2.1 Justificación de Normalización (Tercera Forma Normal)
El modelo se descompuso en **10 tablas relacionales** para cumplir estrictamente con 1FN, 2FN y 3FN:
- **1FN (Atomicidad):** Cada columna contiene un único valor atómico. Las colecciones (como ingredientes o arrays simples) se tipifican formalmente, eliminando datos repetitivos en cadenas separadas por comas.
- **2FN (Dependencia Funcional Completa):** Todas las columnas que no forman parte de la clave primaria dependen de forma directa e íntegra de la clave primaria (UUID). No existen dependencias parciales en tablas con claves compuestas.
- **3FN (Eliminación de Dependencias Transitivas):** Se desacoplaron los catálogos del sistema (ejercicios y comidas OMS) de los registros de cumplimiento diario del usuario (`workout_logs`, `daily_meal_completions`). La tabla `profiles` está enlazada 1:1 con `auth.users` mediante UUID, desacoplando credenciales de acceso de los atributos del perfil deportivo.

### 2.2 Diagrama Entidad-Relación (Mermaid)

```mermaid
erDiagram
    auth_users ||--|| profiles : "1:1 extiende datos"
    profiles ||--o{ body_compositions : "1:N historial antropométrico"
    profiles ||--o{ workout_logs : "1:N sesiones de ejercicio"
    profiles ||--o{ daily_water_logs : "1:N balance de hidratación"
    profiles ||--o{ daily_meal_completions : "1:N comidas completadas"
    profiles ||--o{ exercises : "1:N ejercicios creados (is_system=FALSE)"
    profiles ||--o{ meals : "1:N recetas creadas (is_system=FALSE)"

    workout_logs ||--o{ workout_exercise_completions : "1:N desglose de ejercicios"
    exercises ||--o{ workout_exercise_completions : "1:N detalle realizado"
    meals ||--o{ daily_meal_completions : "1:N receta base"

    profiles {
        uuid id PK,FK
        text full_name
        text gender
        text fitness_goal
        text membership_tier
        numeric weight_kg
        numeric height_cm
        int age
        int weekly_training_goal
        text role
    }

    body_compositions {
        uuid id PK
        uuid user_id FK
        numeric weight_kg
        numeric height_cm
        numeric bmi
        numeric body_fat_percentage
        numeric muscle_mass_kg
        numeric fat_mass_kg
        text classification
        timestamptz recorded_at
    }

    exercises {
        uuid id PK
        text code UK
        text title
        text details
        text target_muscle
        text instructions
        int rest_seconds
        text image_url
        boolean is_system
        uuid created_by FK
        text target_gender
        text target_goal
    }

    workout_logs {
        uuid id PK
        uuid user_id FK
        date workout_date UK
        boolean completed
        timestamptz completed_at
        int weekly_session_number
        int total_exercises
        int completed_exercises
    }

    workout_exercise_completions {
        uuid id PK
        uuid workout_log_id FK
        uuid exercise_id FK
        text exercise_code
        text exercise_title
        int sets_completed
        int reps_completed
        numeric weight_used_kg
        boolean completed
    }

    daily_water_logs {
        uuid id PK
        uuid user_id FK
        date log_date UK
        int glasses_drank
        int daily_goal_glasses
        int milliliter_per_glass
    }

    meals {
        uuid id PK
        text title
        text meal_time
        numeric calories
        numeric protein_grams
        numeric carbs_grams
        numeric fats_grams
        text_array ingredients
        text instructions
        text image_url
        boolean is_system
        uuid created_by FK
        text target_gender
        text target_goal
    }

    daily_meal_completions {
        uuid id PK
        uuid user_id FK
        date log_date
        text meal_time
        uuid meal_id FK
        text meal_title
        numeric calories
        numeric protein_grams
        numeric carbs_grams
        numeric fats_grams
    }

    gym_schedules {
        int day_of_week PK
        text day_name
        time open_time
        time close_time
        boolean is_closed
    }

    gym_capacity_settings {
        int id PK
        int max_capacity
        int warning_threshold_percent
        int current_simulated_occupancy
    }
```

---

## 3. INTEGRIDAD REFERENCIAL Y CONTROL DE DOMINIO

### 3.1 Decisiones de Integridad Referencial (`CASCADE` vs `RESTRICT`)
- **`ON DELETE CASCADE`:**
  - `profiles` -> `auth.users`: Si una cuenta es eliminada en el módulo de autenticación por cumplimiento de privacidad (GDPR / regulación local), el perfil deportivo y sus bitácoras de entrenamiento, agua y composición se eliminan en cascada para no dejar datos huérfanos.
  - `workout_exercise_completions` -> `workout_logs`: La tabla de detalle depende directamente de la cabecera de la sesión. Si se anula la sesión, se eliminan sus detalles.
- **`ON DELETE RESTRICT` (Protección de Historiales):**
  - `workout_exercise_completions` -> `exercises`: Si un entrenador o usuario desea borrar un ejercicio del catálogo, PostgreSQL **rechaza** la eliminación si dicho ejercicio ya fue completado y registrado en el historial de algún socio.
  - `daily_meal_completions` -> `meals`: Mantiene intactos los historiales calóricos de los socios aunque se modifique el recetario general.

### 3.2 Restricciones de Negocio (CHECK Constraints)
Para blindar la base de datos contra inconsistencias detectadas durante la fase de depuración móvil:
1. **Límites de Peso y Altura Realistas:**
   - `ck_profiles_weight`: `weight_kg BETWEEN 30.0 AND 350.0` (rechaza datos extremos o errores de tipeo como 1000 kg).
   - `ck_profiles_height`: `height_cm BETWEEN 100.0 AND 250.0`.
   - `ck_profiles_age`: `age BETWEEN 12 AND 120`.
2. **Control de Ocupación de Gimnasio:**
   - `ck_gym_capacity_max`: `max_capacity BETWEEN 1 AND 500`.
   - `ck_gym_warning_threshold`: `warning_threshold_percent BETWEEN 1 AND 100`.
3. **Control de Hidratación:**
   - `ck_daily_water_glasses`: `glasses_drank >= 0 AND glasses_drank <= 50`.
4. **Dominio Estricto en Enums Simulados:**
   - Género: `gender IN ('Hombre', 'Mujer', 'Otro')`.
   - Membresía: `membership_tier IN ('BASIC', 'PRO', 'BLACK')`.
   - Rol: `role IN ('student', 'trainer', 'admin')`.

---

## 4. SEGURIDAD Y ROW LEVEL SECURITY (RLS)

### 4.1 Modelo de Amenazas en Clientes Móviles
En aplicaciones cliente (iOS/Android), el archivo binario o JavaScript se ejecuta en el dispositivo del usuario. Un usuario malicioso puede inspeccionar las peticiones de red o modificar el cliente para consultar la API de Supabase directamente con su clave pública (`anon key`).
Por esta razón, **la seguridad no puede depender del frontend móvil**. PostgreSQL con **Row Level Security (RLS)** evalúa a nivel de motor de base de datos cada fila antes de leerla, escribirla o modificarla.

### 4.2 Matriz de Políticas RLS Implementada

| Tabla | SELECT | INSERT | UPDATE | DELETE | Justificación |
|---|---|---|---|---|---|
| `profiles` | Propio o Admin | Trigger Auth | Propio (sin cambiar rol) | Solo Admin | Protege datos personales y evita auto-promoción a admin |
| `body_compositions` | Solo dueño | Solo dueño | Solo dueño | Solo dueño | Información médica y antropométrica privada |
| `exercises` | Todos (público OMS + propios) | Solo creador / Admin | Solo creador / Admin | Solo creador / Admin | Catálogo base visible para todos, editable solo por el autor |
| `workout_logs` | Solo dueño | Solo dueño | Solo dueño | Solo dueño | Registro privado de esfuerzo semanal |
| `workout_exercise_completions` | Solo dueño | Solo dueño | Solo dueño | Solo dueño | Aislamiento verificado vía `workout_log_id` |
| `daily_water_logs` | Solo dueño | Solo dueño | Solo dueño | Solo dueño | Privacidad del consumo de agua diario |
| `meals` | Todos (público OMS + propias) | Solo creador / Admin | Solo creador / Admin | Solo creador / Admin | Recetas del sistema compartidas, recetas personales aisladas |
| `daily_meal_completions` | Solo dueño | Solo dueño | Solo dueño | Solo dueño | Historial nutricional privado |
| `gym_schedules` | Público (anon y auth) | Solo Admin | Solo Admin | Solo Admin | Horarios de acceso al gimnasio |
| `gym_capacity_settings` | Público (anon y auth) | Solo Admin | Solo Admin | Solo Admin | Información de aforo en tiempo real para todos |

### 4.3 Almacenamiento Seguro (Supabase Storage)
Se definieron dos buckets de archivos con políticas RLS:
1. **`avatars` (Público para lectura):**
   - Lectura: Permitida para todos los usuarios autenticados.
   - Escritura: Restringida a la carpeta del propio usuario (`storage.foldername(name)[1] = auth.uid()::text`).
2. **`meal-photos` (Privado):**
   - Lectura y Escritura: Estrictamente restringido al propietario de la foto.

---

## 5. ESTRATEGIA DE MIGRACIÓN Y DESPLIEGUE

### 5.1 Estructura de Archivos Preparados
Los scripts fueron estructurados de forma modular y numerada para garantizar idempotencia y trazabilidad:
```text
mi-gimnasio-app/
├── supabase/
│   ├── config.jsonc                             [COMPLETADO] Configuración Supabase CLI
│   ├── seed.sql                                 [COMPLETADO] Semillas de prueba
│   ├── migrations/
│   │   ├── 20261130000001_01_schema.sql         [COMPLETADO] Definición de las 10 tablas
│   │   ├── 20261130000002_02_constraints_indexes.sql [COMPLETADO] Restricciones CHECK e índices
│   │   ├── 20261130000003_03_auth_profiles.sql  [COMPLETADO] Disparadores de auth y perfiles
│   │   ├── 20261130000004_04_rls_permissions.sql [COMPLETADO] Políticas RLS y Storage
│   │   └── 20261130000005_05_initial_data.sql   [COMPLETADO] Catálogos oficiales OMS y Aforo
│   └── tests/
│       └── 01_rls_and_integrity_tests.sql       [COMPLETADO] Script de pruebas SQL
├── scripts/database/
│   ├── create_test_users.sh                     [COMPLETADO] Automatización de usuarios de prueba
│   └── verify_setup.sh                          [COMPLETADO] Verificación de integridad post-despliegue
└── docs/database/
    ├── 01_analisis.md                           [COMPLETADO] Análisis de requerimientos
    ├── 02_modelo_entidad_relacion.md            [COMPLETADO] Diagrama ER y justificación 3FN
    ├── 03_diccionario_datos.md                  [COMPLETADO] Diccionario formal de 10 tablas
    ├── 04_integridad_referencial.md             [COMPLETADO] Acciones referenciales e índices
    ├── 05_matriz_permisos.md                    [COMPLETADO] Matriz RLS y seguridad
    ├── 06_plan_pruebas.md                       [COMPLETADO] Casos de prueba CP-01 a CP-13
    ├── 07_guia_despliegue.md                    [COMPLETADO] Guía paso a paso para estudiantes
    └── 08_informe_profesor.md                   [ESTE DOCUMENTO]
```

### 5.2 Pasos de Despliegue (A ejecutar tras aprobación)
1. **Vinculación con el Proyecto en la Nube:**
   ```bash
   npx supabase link --project-ref <ID_DEL_PROYECTO_DEL_EQUIPO>
   ```
2. **Aplicación de Migraciones Versionadas:**
   ```bash
   npx supabase db push
   ```
3. **Carga de Datos Semilla para Demostración:**
   ```bash
   npx supabase db execute --file supabase/seed.sql
   ```
4. **Verificación Automatizada de Seguridad:**
   ```bash
   npx supabase db execute --file supabase/tests/01_rls_and_integrity_tests.sql
   ```

---

## 6. PLAN DE PRUEBAS Y VALIDACIÓN

Se diseñó una batería de **13 casos de prueba estructurados (CP-01 al CP-13)** que validan:
- **CP-01 a CP-04 (Restricciones de Dominio):** Rechazo de peso menor a 30 kg o mayor a 350 kg; rechazo de alturas y edades inválidas; rechazo de cadenas inválidas en género o membresía.
- **CP-05 a CP-07 (Integridad Referencial):** Eliminación en cascada de perfiles huérfanos; rechazo (`RESTRICT`) al intentar borrar ejercicios en uso histórico; unicidad por fecha en entrenamientos y agua.
- **CP-08 a CP-11 (Seguridad y RLS):** Validación de lectura de catálogos públicos; aislamiento absoluto de registros entre socios; bloqueo de intentos de auto-escalación a rol `admin`.
- **CP-12 y CP-13 (Rendimiento y Triggers):** Creación automática del perfil ante registro de nuevo usuario (`auth.users`) y actualización automática de marca temporal `updated_at`.

Todas las pruebas están programadas en `supabase/tests/01_rls_and_integrity_tests.sql` dentro de una transacción con `ROLLBACK` para ejecutarse sin ensuciar la base de datos de producción.

---

## 7. ESTADO DE PREPARACIÓN Y EVIDENCIA TÉCNICA

| Componente / Entregable | Ubicación del Archivo | Estado Oficial |
|---|---|---|
| Análisis y Requerimientos de Datos | `docs/database/01_analisis.md` | `COMPLETADO Y VERIFICADO` |
| Modelo Entidad-Relación y Diagrama | `docs/database/02_modelo_entidad_relacion.md` | `COMPLETADO Y VERIFICADO` |
| Diccionario de Datos Formal | `docs/database/03_diccionario_datos.md` | `COMPLETADO Y VERIFICADO` |
| Integridad Referencial e Índices | `docs/database/04_integridad_referencial.md` | `COMPLETADO Y VERIFICADO` |
| Matriz de Permisos RLS y Storage | `docs/database/05_matriz_permisos.md` | `COMPLETADO Y VERIFICADO` |
| Plan de Pruebas (CP-01 al CP-13) | `docs/database/06_plan_pruebas.md` | `COMPLETADO Y VERIFICADO` |
| Guía Didáctica de Despliegue CLI | `docs/database/07_guia_despliegue.md` | `COMPLETADO Y VERIFICADO` |
| Supabase CLI Instalado localmente | `package.json` (`devDependencies: supabase@^3.4.0`) | `COMPLETADO Y VERIFICADO` |
| Configuración Base CLI | `supabase/config.jsonc`, `supabase/.gitignore` | `COMPLETADO Y VERIFICADO` |
| Variables de Entorno Seguras | `.env.example` y `.gitignore` protegido | `COMPLETADO Y VERIFICADO` |
| Migración 01: Estructura de Tablas | `supabase/migrations/20261130000001_01_schema.sql` | `PREPARADO PENDIENTE DE EJECUCIÓN` |
| Migración 02: Checks e Índices | `supabase/migrations/20261130000002_02_constraints_indexes.sql` | `PREPARADO PENDIENTE DE EJECUCIÓN` |
| Migración 03: Auth y Triggers | `supabase/migrations/20261130000003_03_auth_profiles.sql` | `PREPARADO PENDIENTE DE EJECUCIÓN` |
| Migración 04: Políticas RLS y Storage | `supabase/migrations/20261130000004_04_rls_permissions.sql` | `PREPARADO PENDIENTE DE EJECUCIÓN` |
| Migración 05: Catálogos OMS | `supabase/migrations/20261130000005_05_initial_data.sql` | `PREPARADO PENDIENTE DE EJECUCIÓN` |
| Semillas de Datos Realistas | `supabase/seed.sql` | `PREPARADO PENDIENTE DE EJECUCIÓN` |
| Script de Pruebas Automatizadas | `supabase/tests/01_rls_and_integrity_tests.sql` | `PREPARADO PENDIENTE DE EJECUCIÓN` |
| Scripts Shell de Soporte | `scripts/database/*.sh` | `PREPARADO PENDIENTE DE EJECUCIÓN` |
| Ejecución de Migraciones Remotas | Supabase Cloud Database | `REQUIERE APROBACIÓN DEL PROFESOR` |
| Integración del SDK en la App Móvil | `src/services/` | `REQUIERE APROBACIÓN DEL PROFESOR` |

---

## 8. SECCIÓN DE APROBACIÓN FORMAL DEL PROFESOR

Este apartado está destinado a la revisión técnica por parte del docente evaluador.

### 8.1 Criterios de Aprobación
- [ ] **Modelo Relacional:** Cumple con la Tercera Forma Normal (3FN) y no presenta redundancias no justificadas.
- [ ] **Seguridad Móvil:** Las políticas RLS cubren la totalidad de las 10 tablas y aíslan los datos de los estudiantes.
- [ ] **Restricciones de Dominio:** Los límites de peso (30-350 kg), altura y aforo previenen desbordes en la interfaz móvil.
- [ ] **Estrategia de Despliegue:** Migraciones versionadas y reproducibles mediante Supabase CLI.
- [ ] **Compromiso Ético:** No se ejecutó ninguna sentencia de creación ni modificación antes de la revisión docente.

### 8.2 Dictamen Docente
- **Estado del Dictamen:** [  ] APROBADO SIN OBSERVACIONES  /  [  ] APROBADO CON OBSERVACIONES  /  [  ] REQUIERE AJUSTES
- **Nombre del Profesor Evaluador:** ____________________________________________________
- **Firma del Docente:** _________________________________________________________________
- **Fecha de Revisión:** ______ / ______ / 2026
- **Observaciones / Instrucciones para el equipo:**
  __________________________________________________________________________________________
  __________________________________________________________________________________________
  __________________________________________________________________________________________

---
*Informe generado con rigor arquitectónico para la materia de Desarrollo de Aplicaciones Móviles.*
