# 01. Análisis Integral del MVP — FitLife (Mi Gimnasio Pro)

## 1. Identificación del Proyecto y Problema que Resuelve
* **Nombre de la Aplicación:** FitLife / Mi Gimnasio Pro
* **Tecnología Frontend:** React Native 0.88.1, Expo SDK 58, Expo Router 58, TypeScript 6.0, React 19.3.
* **Problema que Resuelve:**
  Los socios de gimnasios tradicionales suelen carecer de un acompañamiento integral y ordenado para monitorear su entrenamiento, asistencia, nutrición y control de acceso. FitLife digitaliza y centraliza la experiencia deportiva de los socios:
  1. **Control de Acceso y Estatus:** Credencial digital con código QR dinámico que refleja nombre, membresía activa y fecha de vigencia.
  2. **Monitoreo de Aforo en Tiempo Real:** Permite conocer la afluencia de personas en sala (capacidad máxima de 80 socios) para planificar visitas seguras.
  3. **Plan de Entrenamiento Dinámico:** Rutinas adaptadas a las recomendaciones de la Organización Mundial de la Salud (OMS) según el sexo biológico (*Hombre*, *Mujer*, *Otro*) y objetivo (*Aumentar masa*, *Adelgazar*, *Ganar fuerza*), con biblioteca para crear ejercicios propios.
  4. **Seguimiento Antropométrico y Composición Corporal:** Cálculo interactivo de IMC y porcentaje de grasa corporal según la fórmula adulta de Deurenberg et al.
  5. **Nutrición y Control de Hidratación:** Planes de alimentación adaptados a la tasa metabólica basal (Mifflin-St Jeor), registro de agua en bloques de 250 ml contra toques accidentales y creador de recetas con fotos de cámara o galería.
  6. **Planificación y Horarios Semanales:** Calendario para apartar días y horarios de entrenamiento durante la semana.

---

## 2. Tecnologías y Funcionalidades Identificadas

### 2.1. Arquitectura y Componentes
* **Navegación:** `expo-router` con `Stack` nativo (`src/app/_layout.tsx`), pantalla principal (`src/app/index.tsx`), autenticación (`src/app/auth.tsx`) y modal de credencial (`src/app/qr-access.tsx`).
* **Componentes Modulares:**
  * `src/components/QrStatusModal.tsx`: Credencial de socio y visualización de estatus.
  * `src/components/WeeklyCalendarScheduler.tsx`: Calendario semanal y agendamiento de horarios.
  * `src/components/MuscleFatCalculator.tsx`: Evaluación antropométrica interactiva (IMC y % Grasa).
  * `src/components/WarmupInteractiveModal.tsx`: Calentamiento previo de 5 minutos con instrucciones y fotos.
* **Lógica y Cálculos Científicos:**
  * `src/utils/healthCalculations.ts`: Fórmulas OMS para BMR, TDEE, IMC, Deurenberg y distribución de macronutrientes.
  * `src/utils/security.ts`: Validación estricta de contraseñas y filtro de palabras altisonantes/groserías.
* **Catálogos de Datos:**
  * `src/data/omsRecommendations.ts`: Ejercicios, calentamientos y recetas predeterminadas.
* **Persistencia Actual en el MVP:**
  * Almacenamiento local mediante `@react-native-async-storage/async-storage` (`src/services/storage.ts`) y capa de respaldo local en SQLite con `expo-sqlite` (`src/services/database.ts`).

---

## 3. Tipos de Usuarios y Operaciones

| Tipo de Usuario | Rol Propuesto | Operaciones que Realiza |
|---|---|---|
| **Socio / Atleta (Registrado)** | `socio` | Iniciar sesión, registrarse, actualizar sus datos físicos (peso, altura, edad, género, pronombres), consultar y marcar rutinas/ejercicios, registrar hidratación (+250 ml), crear ejercicios y recetas personalizadas, apartar horarios en el calendario semanal, calcular composición física (IMC/% Grasa), consultar su credencial QR y solicitar cambio de membresía. |
| **Entrenador / Staff** | `entrenador` | Consultar perfiles de socios asignados, verificar asistencias, supervisar aforo y validar técnicas de entrenamiento. *(Funcionalidad futura del gimnasio)*. |
| **Administrador del Gimnasio** | `admin` | Administrar planes de membresía, actualizar aforo máximo de la sala, gestionar el catálogo de ejercicios oficiales de la OMS y validar pagos en caja. |
| **Usuario Anónimo / No Autenticado** | `anon` | Visualizar la pantalla de bienvenida / login, registrarse como nuevo socio y consultar información general de paquetes de membresía. No tiene acceso a datos privados de otros socios. |

---

## 4. Requerimientos de Persistencia y Seguridad

### 4.1. Información que Requiere Persistencia en la Nube (PostgreSQL)
1. **Perfiles de Usuario (`profiles`):** Nombre, edad, peso, estatura, género, pronombres, objetivo fitness, nivel de membresía, estatus de membresía, avatar y tema visual.
2. **Historial de Composición Corporal (`body_compositions`):** Mediciones periódicas de masa muscular (kg), grasa corporal (%), IMC y enfoque físico.
3. **Catálogo de Ejercicios (`exercises`):** Ejercicios base del sistema (OMS) y ejercicios propios personalizados creados por cada socio.
4. **Registro de Entrenamientos Diarios (`workout_logs`):** Sesiones finalizadas por fecha, minutos entrenados y conteo semanal.
5. **Completitud de Ejercicios (`workout_exercise_completions`):** Detalle de qué ejercicios completó el usuario en una fecha específica.
6. **Registro de Hidratación (`daily_water_logs`):** Consumo de agua por día (ml) con límite biológico.
7. **Catálogo de Comidas y Recetas (`meals`):** Recetas del sistema y recetas personalizadas creadas por socios.
8. **Consumo de Comidas Diario (`daily_meal_completions`):** Registro de comidas marcadas como "ya consumidas".
9. **Horarios Apartados en Calendario (`gym_schedules`):** Días, horas planeadas, rutinas y notas personales de reserva.
10. **Ajustes de Aforo del Gimnasio (`gym_capacity_settings`):** Configuración de cupo máximo (80 personas) y estado del aforo en sala.

### 4.2. Información que Permanece Exclusivamente en el Frontend
* **Estados transitorios de UI:** Pestaña activa (`activeNav`), modal visible, tiempo restante en el temporizador de descanso, texto temporal en campos de entrada antes de guardar.
* **Caché offline temporal:** Copia local de lectura en `AsyncStorage` / SQLite para funcionamiento fluido sin conexión inmediata.

### 4.3. Necesidades de Almacenamiento de Archivos (Supabase Storage)
* **Bucket `avatars`:** Fotografías de perfil de los socios para su credencial QR.
* **Bucket `meal-photos`:** Fotografías de platillos saludables tomadas con cámara o subidas de la galería.

---

## 5. Hallazgos, Inconsistencias y Riesgos en el MVP Actual

1. **Autenticación Localizada sin Cifrado en Reposo:**
   * *Hallazgo:* En el MVP actual, las contraseñas se almacenan en texto plano dentro de `AsyncStorage` y SQLite local.
   * *Riesgo:* Si se extrae el dispositivo, las credenciales quedan expuestas.
   * *Solución con Supabase:* Delegar la autenticación completamente a `auth.users` de Supabase, que utiliza algoritmos robustos de hash (bcrypt) y tokens JWT seguros.
2. **Identificadores Generados en Cliente:**
   * *Hallazgo:* Los IDs de usuario se generaban con timestamps y cadenas pseudoaleatorias (`fit_1732...`).
   * *Riesgo:* Colisiones de ID en entornos multiusuario concurrentes.
   * *Solución:* Usar UUID v4 estándar (`gen_random_uuid()`) garantizados por PostgreSQL.
3. **Falta de Validación Centralizada de Negocio:**
   * *Hallazgo:* Límites como peso entre 30 y 350 kg dependían exclusivamente del código en TypeScript.
   * *Riesgo:* Peticiones directas a la API podrían insertar valores absurdos como 1,000 kg o porcentajes negativos.
   * *Solución:* Imponer restricciones `CHECK` en el motor relacional de PostgreSQL.

---

## 6. Suposiciones, Decisiones Pendientes y Alcance Propuesto

* **Suposición 1:** El gimnasio opera con membresías mensuales de cobro en mostrador/caja (`Básico: $399`, `Intermedio: $599`, `Pro: $899`). La app solo registra la solicitud y el estatus cambia a `activo` cuando caja valida el pago.
* **Suposición 2:** Los ejercicios y recetas del sistema creados por la OMS son de lectura pública para todos los usuarios autenticados, mientras que los ejercicios y recetas creados por un socio son estrictamente privados de su autor.
* **Decisión Pendiente (Para el Profesor):** Confirmar si los entrenadores tendrán un panel web o móvil independiente en etapas futuras o si permanecerán como socios avanzados.
* **Alcance de esta Etapa:** Diseño técnico completo del esquema, diccionario, restricciones, RLS, scripts de prueba y preparación de Supabase CLI, sin aplicar migraciones remotas hasta contar con la autorización formal del docente.
