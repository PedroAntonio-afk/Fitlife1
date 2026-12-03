import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import {
  formatSupabaseErrorMessage,
  getSupabaseClient,
  isSupabaseConfigured,
  isSupabaseConnectionError,
} from '@/lib/supabase';
import type {
  BodyComposition,
  CustomExercise,
  FitnessGoal,
  Gender,
  MealRecipe,
} from '@/types/auth';

export type DataSourceKind = 'supabase' | 'cache' | 'empty' | 'error';

export interface DataResult<T> {
  data: T;
  source: DataSourceKind;
  errorMessage: string | null;
  isConnectionError: boolean;
  syncedAt: string | null;
}

export interface RoutineExercise {
  id: string;
  code: string;
  title: string;
  targetMuscle: string;
  sets: number;
  reps: string;
  restSeconds: number;
  instructions: string;
  image: string;
  isSuperset?: boolean;
  supersetNote?: string;
  completed: boolean;
  isCustom?: boolean;
}

export interface GymCapacityInfo {
  maxCapacity: number;
  currentOccupancy: number;
  openingHours: string;
  occupancyPercent: number;
}

export interface GymScheduleItem {
  id: string;
  scheduleDate: string; // YYYY-MM-DD
  time: string;
  focus: string;
  note?: string;
}

export interface WorkoutSummary {
  daysCompleted: number;
  minutesToday: number;
  lastCompletedWorkoutDate: string | null;
  completedToday: boolean;
  totalMinutes: number;
}

export interface MealsSnapshot {
  meals: MealRecipe[];
  consumedMealIds: string[];
  consumedByCategory: Record<string, boolean>;
}

interface CacheEnvelope<T> {
  data: T;
  syncedAt: string;
}

const CACHE_PREFIX = '@fitlife_supabase_cache_v1_';
const DEFAULT_EXERCISE_IMAGE =
  'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=400&auto=format&fit=crop';
const DEFAULT_MEAL_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=400&auto=format&fit=crop';

export function getLocalDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isServerRuntime(): boolean {
  return Platform.OS === 'web' && typeof window === 'undefined';
}

export async function readScopedCache<T>(scopeId: string, key: string): Promise<CacheEnvelope<T> | null> {
  if (isServerRuntime()) return null;
  try {
    const raw = await AsyncStorage.getItem(`${CACHE_PREFIX}${scopeId}_${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (parsed && 'data' in parsed && typeof parsed.syncedAt === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function writeScopedCache<T>(scopeId: string, key: string, data: T): Promise<string> {
  const syncedAt = new Date().toISOString();
  if (isServerRuntime()) return syncedAt;
  try {
    const envelope: CacheEnvelope<T> = { data, syncedAt };
    await AsyncStorage.setItem(`${CACHE_PREFIX}${scopeId}_${key}`, JSON.stringify(envelope));
  } catch {
    // No bloquear el flujo principal si falla el cache local
  }
  return syncedAt;
}

export async function clearUserCaches(userId: string): Promise<void> {
  if (isServerRuntime()) return;
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const prefix = `${CACHE_PREFIX}${userId}_`;
    const userKeys = allKeys.filter((k) => k.startsWith(prefix));
    if (userKeys.length > 0) {
      await AsyncStorage.multiRemove(userKeys);
    }
  } catch {
    // Ignorar error de limpieza de cache
  }
}

function offlineCacheMessage(syncedAt: string): string {
  const shortTime = syncedAt.slice(0, 16).replace('T', ' ');
  return `Modo sin conexión: mostrando copia local sincronizada (${shortTime}).`;
}

async function resolveWithCacheFallback<T>(
  scopeId: string,
  cacheKey: string,
  emptyValue: T,
  error: unknown
): Promise<DataResult<T>> {
  const isConnErr = isSupabaseConnectionError(error);
  if (isConnErr) {
    const cached = await readScopedCache<T>(scopeId, cacheKey);
    if (cached) {
      return {
        data: cached.data,
        source: 'cache',
        errorMessage: offlineCacheMessage(cached.syncedAt),
        isConnectionError: true,
        syncedAt: cached.syncedAt,
      };
    }
  }

  return {
    data: emptyValue,
    source: 'error',
    errorMessage: formatSupabaseErrorMessage(error),
    isConnectionError: isConnErr,
    syncedAt: null,
  };
}

// ---------------------------------------------------------------------------
// 1. Aforo y horario del gimnasio (public.gym_capacity_settings)
// ---------------------------------------------------------------------------
export async function fetchGymCapacity(): Promise<DataResult<GymCapacityInfo | null>> {
  if (!isSupabaseConfigured()) {
    return resolveWithCacheFallback('global', 'gym_capacity', null, new Error('Supabase no está configurado.'));
  }

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('gym_capacity_settings')
      .select('max_capacity, current_occupancy_estimate, opening_hours')
      .eq('id', 1)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return {
        data: null,
        source: 'empty',
        errorMessage: null,
        isConnectionError: false,
        syncedAt: new Date().toISOString(),
      };
    }

    const maxCap = Math.max(1, Number(data.max_capacity) || 100);
    const currentOcc = Math.max(0, Number(data.current_occupancy_estimate) || 0);
    const percent = Math.min(100, Math.max(0, Math.round((currentOcc / maxCap) * 100)));

    const payload: GymCapacityInfo = {
      maxCapacity: maxCap,
      currentOccupancy: currentOcc,
      openingHours: String(data.opening_hours || ''),
      occupancyPercent: percent,
    };

    const syncedAt = await writeScopedCache('global', 'gym_capacity', payload);
    return {
      data: payload,
      source: 'supabase',
      errorMessage: null,
      isConnectionError: false,
      syncedAt,
    };
  } catch (err) {
    return resolveWithCacheFallback('global', 'gym_capacity', null, err);
  }
}

// ---------------------------------------------------------------------------
// 2. Composición corporal (public.body_compositions)
// ---------------------------------------------------------------------------
export async function fetchLatestBodyComposition(
  userId: string
): Promise<DataResult<BodyComposition | null>> {
  if (!isSupabaseConfigured()) {
    return resolveWithCacheFallback(userId, 'body_composition', null, new Error('Supabase no está configurado.'));
  }

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('body_compositions')
      .select('muscle_kg, fat_percentage, bmi, focus, logged_date, created_at')
      .eq('user_id', userId)
      .order('logged_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      await writeScopedCache(userId, 'body_composition', null);
      return {
        data: null,
        source: 'empty',
        errorMessage: null,
        isConnectionError: false,
        syncedAt: new Date().toISOString(),
      };
    }

    const focusRaw = String(data.focus || 'Músculo');
    const focus: BodyComposition['focus'] =
      focusRaw === 'Grasa' || focusRaw === 'Recomposición' ? focusRaw : 'Músculo';

    const comp: BodyComposition = {
      muscleKg: Number(data.muscle_kg),
      fatPercentage: Number(data.fat_percentage),
      focus,
      lastLoggedDate: String(data.logged_date || getLocalDateISO()),
    };

    const syncedAt = await writeScopedCache(userId, 'body_composition', comp);
    return {
      data: comp,
      source: 'supabase',
      errorMessage: null,
      isConnectionError: false,
      syncedAt,
    };
  } catch (err) {
    return resolveWithCacheFallback(userId, 'body_composition', null, err);
  }
}

export async function saveBodyCompositionRecord(
  userId: string,
  comp: BodyComposition,
  bmi: number
): Promise<BodyComposition> {
  const supabase = getSupabaseClient();
  const loggedDate = comp.lastLoggedDate || getLocalDateISO();
  const safeBmi = Math.min(70, Math.max(10, Number(bmi.toFixed(2))));

  const { data, error } = await supabase
    .from('body_compositions')
    .insert({
      user_id: userId,
      muscle_kg: Number(comp.muscleKg.toFixed(2)),
      fat_percentage: Number(comp.fatPercentage.toFixed(2)),
      bmi: safeBmi,
      focus: comp.focus,
      logged_date: loggedDate,
    })
    .select('muscle_kg, fat_percentage, focus, logged_date')
    .single();

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo guardar la composición corporal en Supabase.'));
  }

  const saved: BodyComposition = {
    muscleKg: Number(data.muscle_kg),
    fatPercentage: Number(data.fat_percentage),
    focus: (data.focus as BodyComposition['focus']) || comp.focus,
    lastLoggedDate: String(data.logged_date),
  };

  await writeScopedCache(userId, 'body_composition', saved);
  return saved;
}

// ---------------------------------------------------------------------------
// 3. Agua diaria (public.daily_water_logs)
// ---------------------------------------------------------------------------
export async function fetchDailyWaterIntake(
  userId: string,
  dateStr: string = getLocalDateISO()
): Promise<DataResult<number>> {
  const cacheKey = `water_${dateStr}`;
  if (!isSupabaseConfigured()) {
    return resolveWithCacheFallback(userId, cacheKey, 0, new Error('Supabase no está configurado.'));
  }

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('daily_water_logs')
      .select('milliliters')
      .eq('user_id', userId)
      .eq('log_date', dateStr)
      .maybeSingle();

    if (error) throw error;
    const ml = data ? Math.max(0, Number(data.milliliters) || 0) : 0;
    const syncedAt = await writeScopedCache(userId, cacheKey, ml);

    return {
      data: ml,
      source: 'supabase',
      errorMessage: null,
      isConnectionError: false,
      syncedAt,
    };
  } catch (err) {
    return resolveWithCacheFallback(userId, cacheKey, 0, err);
  }
}

export async function upsertDailyWaterIntake(
  userId: string,
  milliliters: number,
  dateStr: string = getLocalDateISO()
): Promise<number> {
  const supabase = getSupabaseClient();
  const clamped = Math.min(10000, Math.max(0, Math.round(milliliters)));

  const { data, error } = await supabase
    .from('daily_water_logs')
    .upsert(
      {
        user_id: userId,
        log_date: dateStr,
        milliliters: clamped,
      },
      { onConflict: 'user_id,log_date' }
    )
    .select('milliliters')
    .single();

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo guardar el consumo de agua en Supabase.'));
  }

  const saved = Number(data.milliliters);
  await writeScopedCache(userId, `water_${dateStr}`, saved);
  return saved;
}

// ---------------------------------------------------------------------------
// 4. Progreso semanal / entrenamientos (public.workout_logs)
// ---------------------------------------------------------------------------
export async function fetchWorkoutSummary(
  userId: string,
  dateStr: string = getLocalDateISO()
): Promise<DataResult<WorkoutSummary>> {
  const emptySummary: WorkoutSummary = {
    daysCompleted: 0,
    minutesToday: 0,
    lastCompletedWorkoutDate: null,
    completedToday: false,
    totalMinutes: 0,
  };

  if (!isSupabaseConfigured()) {
    return resolveWithCacheFallback(userId, 'workout_summary', emptySummary, new Error('Supabase no está configurado.'));
  }

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('workout_logs')
      .select('workout_date, days_completed_count, minutes_trained')
      .eq('user_id', userId)
      .order('workout_date', { ascending: false });

    if (error) throw error;
    const rows = data ?? [];
    if (rows.length === 0) {
      await writeScopedCache(userId, 'workout_summary', emptySummary);
      return {
        data: emptySummary,
        source: 'empty',
        errorMessage: null,
        isConnectionError: false,
        syncedAt: new Date().toISOString(),
      };
    }

    const todayRow = rows.find((r) => String(r.workout_date) === dateStr);
    const totalMinutes = rows.reduce((acc, r) => acc + (Number(r.minutes_trained) || 0), 0);
    const summary: WorkoutSummary = {
      daysCompleted: rows.length,
      minutesToday: todayRow ? Number(todayRow.minutes_trained) || 0 : Number(rows[0].minutes_trained) || 0,
      lastCompletedWorkoutDate: String(rows[0].workout_date),
      completedToday: Boolean(todayRow),
      totalMinutes,
    };

    const syncedAt = await writeScopedCache(userId, 'workout_summary', summary);
    return {
      data: summary,
      source: 'supabase',
      errorMessage: null,
      isConnectionError: false,
      syncedAt,
    };
  } catch (err) {
    return resolveWithCacheFallback(userId, 'workout_summary', emptySummary, err);
  }
}

export async function logWorkoutSessionForToday(
  userId: string,
  minutesTrained: number,
  dateStr: string = getLocalDateISO(),
  notes?: string
): Promise<WorkoutSummary> {
  const supabase = getSupabaseClient();
  const safeMinutes = Math.min(360, Math.max(5, Math.round(minutesTrained)));

  const { data: existingRows, error: readErr } = await supabase
    .from('workout_logs')
    .select('workout_date, minutes_trained')
    .eq('user_id', userId);

  if (readErr) {
    throw new Error(formatSupabaseErrorMessage(readErr, 'No se pudo consultar el historial de entrenamientos.'));
  }

  const alreadyLoggedToday = (existingRows ?? []).some((r) => String(r.workout_date) === dateStr);
  const nextCount = alreadyLoggedToday ? (existingRows ?? []).length : (existingRows ?? []).length + 1;

  const { error: upsertErr } = await supabase
    .from('workout_logs')
    .upsert(
      {
        user_id: userId,
        workout_date: dateStr,
        days_completed_count: Math.max(1, nextCount),
        minutes_trained: safeMinutes,
        notes: notes?.trim() || 'Sesión registrada desde FitLife',
      },
      { onConflict: 'user_id,workout_date' }
    );

  if (upsertErr) {
    throw new Error(formatSupabaseErrorMessage(upsertErr, 'No se pudo registrar la sesión en Supabase.'));
  }

  const refreshed = await fetchWorkoutSummary(userId, dateStr);
  return refreshed.data;
}

// ---------------------------------------------------------------------------
// 5. Ejercicios y checks diarios (public.exercises + workout_exercise_completions)
// ---------------------------------------------------------------------------
interface RawExerciseRow {
  id: string;
  created_by: string | null;
  code: string;
  title: string;
  target_muscle: string;
  sets: number;
  reps: string;
  rest_seconds: number;
  instructions: string;
  image_url: string | null;
  is_superset: boolean;
  superset_note: string | null;
  is_system: boolean;
  created_at?: string;
}

function mapRowToRoutineExercise(row: RawExerciseRow, completedIds: Set<string>): RoutineExercise {
  return {
    id: String(row.id),
    code: String(row.code),
    title: String(row.title),
    targetMuscle: String(row.target_muscle),
    sets: Number(row.sets),
    reps: String(row.reps),
    restSeconds: Number(row.rest_seconds),
    instructions: String(row.instructions),
    image: row.image_url || DEFAULT_EXERCISE_IMAGE,
    isSuperset: Boolean(row.is_superset),
    supersetNote: row.superset_note || undefined,
    completed: completedIds.has(String(row.id)),
    isCustom: !row.is_system,
  };
}

export function mapRoutineToCustomExercise(ex: RoutineExercise): CustomExercise {
  const durationMinutes = String(Math.max(10, Math.round((ex.sets * 90 + ex.sets * ex.restSeconds) / 60)));
  return {
    id: ex.id,
    title: ex.title,
    focus: ex.targetMuscle,
    minutes: durationMinutes,
    sets: ex.sets,
    reps: ex.reps,
    isSuperset: ex.isSuperset,
    supersetNote: ex.supersetNote,
    caloriesBurned: Math.round(ex.sets * 35),
    description: ex.instructions,
    imageUri: ex.image,
    createdAt: new Date().toISOString(),
  };
}

export async function fetchExercisesForUser(
  userId: string,
  gender: Gender,
  goal: FitnessGoal,
  dateStr: string = getLocalDateISO()
): Promise<DataResult<RoutineExercise[]>> {
  const cacheKey = `exercises_${gender}_${goal}_${dateStr}`;
  if (!isSupabaseConfigured()) {
    return resolveWithCacheFallback(userId, cacheKey, [], new Error('Supabase no está configurado.'));
  }

  try {
    const supabase = getSupabaseClient();
    const [exercisesRes, completionsRes] = await Promise.all([
      supabase
        .from('exercises')
        .select(
          'id, created_by, code, title, target_muscle, sets, reps, rest_seconds, instructions, image_url, is_superset, superset_note, category_gender, category_goal, is_system, created_at'
        )
        .or(`is_system.eq.true,created_by.eq.${userId}`)
        .order('is_system', { ascending: false })
        .order('created_at', { ascending: true }),
      supabase
        .from('workout_exercise_completions')
        .select('exercise_id')
        .eq('user_id', userId)
        .eq('completion_date', dateStr),
    ]);

    if (exercisesRes.error) throw exercisesRes.error;
    if (completionsRes.error) throw completionsRes.error;

    const completedSet = new Set<string>(
      (completionsRes.data ?? []).map((item) => String(item.exercise_id))
    );

    const rows = (exercisesRes.data ?? []).filter((row) => {
      if (!row.is_system) {
        return row.created_by === userId;
      }
      const genderMatch = row.category_gender === 'Todos' || row.category_gender === gender;
      const goalMatch = row.category_goal === 'Todos' || row.category_goal === goal;
      return genderMatch && goalMatch;
    });

    const mapped = rows.map((row) => mapRowToRoutineExercise(row as RawExerciseRow, completedSet));

    if (mapped.length === 0) {
      await writeScopedCache(userId, cacheKey, []);
      return {
        data: [],
        source: 'empty',
        errorMessage: null,
        isConnectionError: false,
        syncedAt: new Date().toISOString(),
      };
    }

    const syncedAt = await writeScopedCache(userId, cacheKey, mapped);
    return {
      data: mapped,
      source: 'supabase',
      errorMessage: null,
      isConnectionError: false,
      syncedAt,
    };
  } catch (err) {
    return resolveWithCacheFallback(userId, cacheKey, [], err);
  }
}

export async function createCustomExerciseInSupabase(
  userId: string,
  gender: Gender,
  goal: FitnessGoal,
  exercise: Omit<CustomExercise, 'id' | 'createdAt'>
): Promise<RoutineExercise> {
  const supabase = getSupabaseClient();
  const sets = Math.min(20, Math.max(1, Math.round(exercise.sets || 3)));
  const focusClean = (exercise.focus || 'General').trim();
  const code = `PROPIO · ${focusClean.toUpperCase()}`.slice(0, 60);

  const { data, error } = await supabase
    .from('exercises')
    .insert({
      created_by: userId,
      code,
      title: exercise.title.trim().slice(0, 150),
      target_muscle: focusClean.slice(0, 100),
      sets,
      reps: (exercise.reps || `${exercise.minutes || '15'} min`).trim().slice(0, 40),
      rest_seconds: 60,
      instructions: (exercise.description || 'Ejecuta con técnica controlada.').trim(),
      image_url: exercise.imageUri || DEFAULT_EXERCISE_IMAGE,
      is_superset: Boolean(exercise.isSuperset),
      superset_note: exercise.supersetNote ?? null,
      category_gender: gender,
      category_goal: goal,
      is_system: false,
    })
    .select(
      'id, created_by, code, title, target_muscle, sets, reps, rest_seconds, instructions, image_url, is_superset, superset_note, is_system'
    )
    .single();

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo guardar el ejercicio en Supabase.'));
  }

  return mapRowToRoutineExercise(data as RawExerciseRow, new Set<string>());
}

export async function deleteCustomExerciseInSupabase(userId: string, exerciseId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('exercises')
    .delete()
    .eq('id', exerciseId)
    .eq('created_by', userId)
    .eq('is_system', false);

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo eliminar el ejercicio en Supabase.'));
  }
}

export async function toggleExerciseCompletionInSupabase(
  userId: string,
  exerciseId: string,
  nextCompleted: boolean,
  dateStr: string = getLocalDateISO()
): Promise<void> {
  const supabase = getSupabaseClient();
  if (nextCompleted) {
    const { error } = await supabase
      .from('workout_exercise_completions')
      .upsert(
        {
          user_id: userId,
          exercise_id: exerciseId,
          completion_date: dateStr,
        },
        { onConflict: 'user_id,exercise_id,completion_date' }
      );
    if (error) {
      throw new Error(formatSupabaseErrorMessage(error, 'No se pudo registrar el ejercicio completado.'));
    }
  } else {
    const { error } = await supabase
      .from('workout_exercise_completions')
      .delete()
      .eq('user_id', userId)
      .eq('exercise_id', exerciseId)
      .eq('completion_date', dateStr);
    if (error) {
      throw new Error(formatSupabaseErrorMessage(error, 'No se pudo desmarcar el ejercicio.'));
    }
  }
}

// ---------------------------------------------------------------------------
// 6. Comidas y checks diarios (public.meals + daily_meal_completions)
// ---------------------------------------------------------------------------
interface RawMealRow {
  id: string;
  created_by: string | null;
  title: string;
  subtitle: string;
  meal_time: string;
  meal_category: 'desayuno' | 'almuerzo' | 'cena' | 'snack';
  calories: number;
  protein_grams: number;
  carbs_grams: number;
  fat_grams: number;
  image_url: string | null;
  ingredients: string[];
  instructions: string[];
  is_custom: boolean;
}

function mapMealRow(row: RawMealRow): MealRecipe {
  return {
    id: String(row.id),
    title: String(row.title),
    subtitle: String(row.subtitle || ''),
    time: String(row.meal_time || '12:00 PM'),
    category: row.meal_category,
    calories: Number(row.calories),
    protein: Number(row.protein_grams),
    carbs: Number(row.carbs_grams),
    fat: Number(row.fat_grams),
    image: row.image_url || DEFAULT_MEAL_IMAGE,
    ingredients: Array.isArray(row.ingredients) ? row.ingredients : [],
    steps: Array.isArray(row.instructions) ? row.instructions : [],
    isCustom: Boolean(row.is_custom),
  };
}

export async function uploadImageToSupabaseStorage(
  bucket: 'avatars' | 'meal-photos',
  userId: string,
  localUri: string
): Promise<string> {
  if (!localUri || /^https?:\/\//i.test(localUri)) {
    return localUri;
  }

  const supabase = getSupabaseClient();
  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();
  const isPng = localUri.toLowerCase().includes('.png') || localUri.startsWith('data:image/png');
  const ext = isPng ? 'png' : 'jpg';
  const contentType = isPng ? 'image/png' : 'image/jpeg';
  const path = `${userId}/${bucket}_${Date.now()}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from(bucket)
    .upload(path, arrayBuffer, { contentType, upsert: true });

  if (uploadErr) {
    throw new Error(formatSupabaseErrorMessage(uploadErr, 'No se pudo subir la imagen a Supabase Storage.'));
  }

  if (bucket === 'avatars') {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }

  const { data: signedData, error: signErr } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 60 * 60 * 24 * 365);

  if (signErr || !signedData?.signedUrl) {
    return path;
  }
  return signedData.signedUrl;
}

export async function fetchMealsForUser(
  userId: string,
  goal: FitnessGoal,
  dateStr: string = getLocalDateISO()
): Promise<DataResult<MealsSnapshot>> {
  const cacheKey = `meals_${goal}_${dateStr}`;
  const emptySnapshot: MealsSnapshot = {
    meals: [],
    consumedMealIds: [],
    consumedByCategory: {},
  };

  if (!isSupabaseConfigured()) {
    return resolveWithCacheFallback(userId, cacheKey, emptySnapshot, new Error('Supabase no está configurado.'));
  }

  try {
    const supabase = getSupabaseClient();
    const [mealsRes, completionsRes] = await Promise.all([
      supabase
        .from('meals')
        .select(
          'id, created_by, title, subtitle, meal_time, meal_category, calories, protein_grams, carbs_grams, fat_grams, image_url, ingredients, instructions, is_custom, category_goal, created_at'
        )
        .or(`is_custom.eq.false,created_by.eq.${userId}`)
        .order('is_custom', { ascending: false })
        .order('created_at', { ascending: true }),
      supabase
        .from('daily_meal_completions')
        .select('meal_id')
        .eq('user_id', userId)
        .eq('consumption_date', dateStr),
    ]);

    if (mealsRes.error) throw mealsRes.error;
    if (completionsRes.error) throw completionsRes.error;

    const filteredRows = (mealsRes.data ?? []).filter((row) => {
      if (row.is_custom) {
        return row.created_by === userId;
      }
      return row.category_goal === 'Todos' || row.category_goal === goal;
    });

    const mappedMeals = filteredRows.map((row) => mapMealRow(row as RawMealRow));
    const consumedMealIds = (completionsRes.data ?? []).map((item) => String(item.meal_id));
    const consumedSet = new Set(consumedMealIds);

    const consumedByCategory: Record<string, boolean> = {};
    for (const meal of mappedMeals) {
      if (consumedSet.has(meal.id)) {
        consumedByCategory[meal.category || 'snack'] = true;
        consumedByCategory[meal.id] = true;
      }
    }

    const snapshot: MealsSnapshot = {
      meals: mappedMeals,
      consumedMealIds,
      consumedByCategory,
    };

    if (mappedMeals.length === 0) {
      await writeScopedCache(userId, cacheKey, snapshot);
      return {
        data: snapshot,
        source: 'empty',
        errorMessage: null,
        isConnectionError: false,
        syncedAt: new Date().toISOString(),
      };
    }

    const syncedAt = await writeScopedCache(userId, cacheKey, snapshot);
    return {
      data: snapshot,
      source: 'supabase',
      errorMessage: null,
      isConnectionError: false,
      syncedAt,
    };
  } catch (err) {
    return resolveWithCacheFallback(userId, cacheKey, emptySnapshot, err);
  }
}

export async function createCustomMealInSupabase(
  userId: string,
  goal: FitnessGoal,
  meal: Omit<MealRecipe, 'id'>
): Promise<MealRecipe> {
  const supabase = getSupabaseClient();
  let finalImageUrl: string | null = meal.image || DEFAULT_MEAL_IMAGE;
  if (finalImageUrl && !/^https?:\/\//i.test(finalImageUrl)) {
    finalImageUrl = await uploadImageToSupabaseStorage('meal-photos', userId, finalImageUrl);
  }

  const calories = Math.min(3000, Math.max(50, Math.round(meal.calories || 400)));
  const protein = Math.min(300, Math.max(0, Math.round(meal.protein || 25)));
  const carbs = Math.min(500, Math.max(0, Math.round(meal.carbs || 40)));
  const fats = Math.min(200, Math.max(0, Math.round(meal.fat || 12)));
  const category = meal.category || 'snack';

  const { data, error } = await supabase
    .from('meals')
    .insert({
      created_by: userId,
      title: meal.title.trim().slice(0, 150),
      subtitle: (meal.subtitle || 'Receta personalizada del socio').trim().slice(0, 180),
      meal_time: (meal.time || '12:00 PM').trim().slice(0, 30),
      meal_category: category,
      calories,
      protein_grams: protein,
      carbs_grams: carbs,
      fat_grams: fats,
      image_url: finalImageUrl,
      ingredients: meal.ingredients?.length ? meal.ingredients : ['Ingredientes según porción'],
      instructions: meal.steps?.length ? meal.steps : ['Preparar al gusto.'],
      is_custom: true,
      category_goal: goal,
    })
    .select(
      'id, created_by, title, subtitle, meal_time, meal_category, calories, protein_grams, carbs_grams, fat_grams, image_url, ingredients, instructions, is_custom'
    )
    .single();

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo guardar la comida en Supabase.'));
  }

  return mapMealRow(data as RawMealRow);
}

export async function deleteCustomMealInSupabase(userId: string, mealId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('meals')
    .delete()
    .eq('id', mealId)
    .eq('created_by', userId)
    .eq('is_custom', true);

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo eliminar la comida en Supabase.'));
  }
}

export async function toggleMealCompletionInSupabase(
  userId: string,
  mealId: string,
  nextCompleted: boolean,
  dateStr: string = getLocalDateISO()
): Promise<void> {
  const supabase = getSupabaseClient();
  if (nextCompleted) {
    const { error } = await supabase
      .from('daily_meal_completions')
      .upsert(
        {
          user_id: userId,
          meal_id: mealId,
          consumption_date: dateStr,
        },
        { onConflict: 'user_id,meal_id,consumption_date' }
      );
    if (error) {
      throw new Error(formatSupabaseErrorMessage(error, 'No se pudo registrar la comida consumida.'));
    }
  } else {
    const { error } = await supabase
      .from('daily_meal_completions')
      .delete()
      .eq('user_id', userId)
      .eq('meal_id', mealId)
      .eq('consumption_date', dateStr);
    if (error) {
      throw new Error(formatSupabaseErrorMessage(error, 'No se pudo desmarcar la comida.'));
    }
  }
}

// ---------------------------------------------------------------------------
// 7. Horarios reservados del gimnasio (public.gym_schedules)
// ---------------------------------------------------------------------------
export async function fetchGymSchedules(userId: string): Promise<DataResult<GymScheduleItem[]>> {
  const cacheKey = 'gym_schedules';
  if (!isSupabaseConfigured()) {
    return resolveWithCacheFallback(userId, cacheKey, [], new Error('Supabase no está configurado.'));
  }

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('gym_schedules')
      .select('id, schedule_date, schedule_time, routine_focus, notes')
      .eq('user_id', userId)
      .order('schedule_date', { ascending: true });

    if (error) throw error;
    const mapped: GymScheduleItem[] = (data ?? []).map((row) => ({
      id: String(row.id),
      scheduleDate: String(row.schedule_date),
      time: String(row.schedule_time),
      focus: String(row.routine_focus),
      note: row.notes ? String(row.notes) : undefined,
    }));

    if (mapped.length === 0) {
      await writeScopedCache(userId, cacheKey, []);
      return {
        data: [],
        source: 'empty',
        errorMessage: null,
        isConnectionError: false,
        syncedAt: new Date().toISOString(),
      };
    }

    const syncedAt = await writeScopedCache(userId, cacheKey, mapped);
    return {
      data: mapped,
      source: 'supabase',
      errorMessage: null,
      isConnectionError: false,
      syncedAt,
    };
  } catch (err) {
    return resolveWithCacheFallback(userId, cacheKey, [], err);
  }
}

export async function upsertGymScheduleInSupabase(
  userId: string,
  schedule: Omit<GymScheduleItem, 'id'> & { id?: string }
): Promise<GymScheduleItem> {
  const supabase = getSupabaseClient();

  const { data: existing, error: lookupErr } = await supabase
    .from('gym_schedules')
    .select('id')
    .eq('user_id', userId)
    .eq('schedule_date', schedule.scheduleDate)
    .limit(1)
    .maybeSingle();

  if (lookupErr) {
    throw new Error(formatSupabaseErrorMessage(lookupErr, 'No se pudo consultar la agenda en Supabase.'));
  }

  if (existing?.id) {
    const { data, error } = await supabase
      .from('gym_schedules')
      .update({
        schedule_time: schedule.time.trim().slice(0, 30),
        routine_focus: schedule.focus.trim().slice(0, 120),
        notes: schedule.note?.trim() || null,
      })
      .eq('id', existing.id)
      .eq('user_id', userId)
      .select('id, schedule_date, schedule_time, routine_focus, notes')
      .single();

    if (error) {
      throw new Error(formatSupabaseErrorMessage(error, 'No se pudo actualizar el horario en Supabase.'));
    }

    return {
      id: String(data.id),
      scheduleDate: String(data.schedule_date),
      time: String(data.schedule_time),
      focus: String(data.routine_focus),
      note: data.notes ? String(data.notes) : undefined,
    };
  }

  const { data, error } = await supabase
    .from('gym_schedules')
    .insert({
      user_id: userId,
      schedule_date: schedule.scheduleDate,
      schedule_time: schedule.time.trim().slice(0, 30),
      routine_focus: schedule.focus.trim().slice(0, 120),
      notes: schedule.note?.trim() || null,
    })
    .select('id, schedule_date, schedule_time, routine_focus, notes')
    .single();

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo apartar el horario en Supabase.'));
  }

  return {
    id: String(data.id),
    scheduleDate: String(data.schedule_date),
    time: String(data.schedule_time),
    focus: String(data.routine_focus),
    note: data.notes ? String(data.notes) : undefined,
  };
}

export async function deleteGymScheduleInSupabase(userId: string, scheduleDate: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('gym_schedules')
    .delete()
    .eq('user_id', userId)
    .eq('schedule_date', scheduleDate);

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo cancelar el horario en Supabase.'));
  }
}
