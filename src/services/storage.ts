import {
  formatSupabaseErrorMessage,
  getSupabaseClient,
  isSupabaseConfigured,
  isSupabaseConnectionError,
  SupabaseConfigurationError,
} from '@/lib/supabase';
import { backupUserToSqlite, clearSqliteUserCache } from '@/services/database';
import {
  clearUserCaches,
  createCustomExerciseInSupabase,
  createCustomMealInSupabase,
  DataResult,
  fetchDailyWaterIntake,
  fetchExercisesForUser,
  fetchLatestBodyComposition,
  fetchMealsForUser,
  fetchWorkoutSummary,
  getLocalDateISO,
  logWorkoutSessionForToday,
  mapRoutineToCustomExercise,
  readScopedCache,
  saveBodyCompositionRecord,
  uploadImageToSupabaseStorage,
  upsertDailyWaterIntake,
  writeScopedCache,
} from '@/services/supabaseData';
import {
  CustomExercise,
  FitnessGoal,
  Gender,
  MealRecipe,
  MembershipTier,
  ThemeMode,
  UserAccount,
  UserFitnessProgress,
  UserProfile,
} from '@/types/auth';
import { calculateBMI } from '@/utils/healthCalculations';

interface RawProfileRow {
  id: string;
  full_name: string;
  age: number;
  weight_kg: number;
  height_cm: number;
  gender: string;
  pronouns: string | null;
  fitness_goal: string;
  membership_tier: string;
  membership_status: string;
  avatar_url: string | null;
  theme_preference: string;
  created_at: string;
}

export function formatMemberSinceDate(dateInput?: string | Date | null): string {
  const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    return `${MONTHS[fallback.getMonth()]} ${fallback.getFullYear()}`;
  }
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function normalizeGender(raw?: string | null): Gender {
  if (raw === 'Mujer' || raw === 'Otro' || raw === 'Hombre') return raw;
  return 'Hombre';
}

function normalizeGoal(raw?: string | null): FitnessGoal {
  if (raw === 'Adelgazar' || raw === 'Ganar fuerza' || raw === 'Aumentar masa') return raw;
  return 'Aumentar masa';
}

function normalizeMembership(raw?: string | null): MembershipTier {
  if (raw === 'Intermedio' || raw === 'Pro' || raw === 'Básico') return raw;
  return 'Básico';
}

function normalizeTheme(raw?: string | null): ThemeMode {
  return raw === 'light' ? 'light' : 'dark';
}

function parseNumericInput(val: string | number | undefined, fallback: number): number {
  const num = typeof val === 'number' ? val : Number.parseFloat(String(val ?? ''));
  return Number.isFinite(num) ? num : fallback;
}

function mapProfileRowToUserProfile(
  row: RawProfileRow,
  userMeta?: Record<string, unknown>
): UserProfile {
  const gender = normalizeGender(row.gender);
  return {
    name: String(row.full_name || 'Socio FitLife'),
    age: String(row.age ?? 28),
    weight: String(row.weight_kg ?? 75),
    height: String(row.height_cm ?? 178),
    targetDays: String(userMeta?.target_days || '5'),
    targetWeeks: String(userMeta?.target_weeks || '4'),
    avatarUri: row.avatar_url || null,
    membershipTier: normalizeMembership(row.membership_tier),
    memberSince: formatMemberSinceDate(row.created_at),
    gender,
    pronouns: row.pronouns || (gender === 'Mujer' ? 'Ella' : gender === 'Otro' ? 'Elle' : 'Él'),
    themeMode: normalizeTheme(row.theme_preference),
    fitnessGoal: normalizeGoal(row.fitness_goal),
    bodyComposition: undefined,
  };
}

export function defaultEmptyProgress(): UserFitnessProgress {
  return {
    daysCompleted: 0,
    minutesTrained: 0,
    kcalBurned: 0,
    waterMilliliters: 0,
    lastCompletedWorkoutDate: null,
    completedMeals: {},
  };
}

async function buildAccountFromSupabase(userId: string, email: string): Promise<UserAccount> {
  const supabase = getSupabaseClient();
  const today = getLocalDateISO();

  const [profileRes, authRes] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'id, full_name, age, weight_kg, height_cm, gender, pronouns, fitness_goal, membership_tier, membership_status, avatar_url, theme_preference, created_at'
      )
      .eq('id', userId)
      .maybeSingle(),
    supabase.auth.getUser(),
  ]);

  if (profileRes.error) {
    throw profileRes.error;
  }

  const userMeta = (authRes.data.user?.user_metadata ?? {}) as Record<string, unknown>;
  let resolvedRow = profileRes.data as RawProfileRow | null;

  if (!resolvedRow) {
    const gender = normalizeGender(userMeta.gender as string | undefined);
    const goal = normalizeGoal(userMeta.fitness_goal as string | undefined);
    const membership = normalizeMembership(userMeta.membership_tier as string | undefined);
    const age = Math.min(99, Math.max(14, Math.round(parseNumericInput(userMeta.age as number, 28))));
    const weight = Math.min(350, Math.max(30, parseNumericInput(userMeta.weight_kg as number, 75)));
    const height = Math.min(250, Math.max(100, parseNumericInput(userMeta.height_cm as number, 178)));

    const { data: insertedRow, error: insertErr } = await supabase
      .from('profiles')
      .upsert(
        {
          id: userId,
          full_name: String(userMeta.full_name || email.split('@')[0] || 'Socio FitLife').slice(0, 120),
          age,
          weight_kg: weight,
          height_cm: height,
          gender,
          pronouns: String(
            userMeta.pronouns || (gender === 'Mujer' ? 'Ella' : gender === 'Otro' ? 'Elle' : 'Él')
          ),
          fitness_goal: goal,
          membership_tier: membership,
          membership_status: 'activo',
          avatar_url: (userMeta.avatar_url as string) || null,
          theme_preference: normalizeTheme(userMeta.theme_preference as string | undefined),
          role: 'socio',
        },
        { onConflict: 'id' }
      )
      .select(
        'id, full_name, age, weight_kg, height_cm, gender, pronouns, fitness_goal, membership_tier, membership_status, avatar_url, theme_preference, created_at'
      )
      .single();

    if (insertErr) throw insertErr;
    resolvedRow = insertedRow as RawProfileRow;
  }

  const profile = mapProfileRowToUserProfile(resolvedRow, userMeta);
  const resolvedGender: Gender = profile.gender ?? 'Hombre';
  const resolvedGoal: FitnessGoal = profile.fitnessGoal ?? 'Aumentar masa';

  const [compRes, waterRes, workoutRes, mealsRes, exercisesRes] = await Promise.all([
    fetchLatestBodyComposition(userId),
    fetchDailyWaterIntake(userId, today),
    fetchWorkoutSummary(userId, today),
    fetchMealsForUser(userId, resolvedGoal, today),
    fetchExercisesForUser(userId, resolvedGender, resolvedGoal, today),
  ]);

  if (compRes.data) {
    profile.bodyComposition = compRes.data;
  }

  const progress: UserFitnessProgress = {
    daysCompleted: workoutRes.data.daysCompleted,
    minutesTrained: workoutRes.data.minutesToday,
    kcalBurned: workoutRes.data.totalMinutes * 6,
    waterMilliliters: waterRes.data,
    lastCompletedWorkoutDate: workoutRes.data.lastCompletedWorkoutDate,
    completedMeals: mealsRes.data.consumedByCategory,
  };

  const account: UserAccount = {
    id: userId,
    email,
    password: '', // Nunca se almacenan contraseñas en cliente usando Supabase Auth
    createdAt: resolvedRow.created_at,
    profile,
    progress,
    customExercises: exercisesRes.data.filter((ex) => ex.isCustom).map(mapRoutineToCustomExercise),
    customMeals: mealsRes.data.meals.filter((m) => m.isCustom),
  };

  await writeScopedCache(userId, 'account_snapshot', account);
  await backupUserToSqlite(account);
  return account;
}

export async function registerAccount(
  email: string,
  password: string,
  profile: UserProfile
): Promise<UserAccount> {
  if (!isSupabaseConfigured()) {
    throw new SupabaseConfigurationError(
      'No se puede registrar la cuenta: falta configurar Supabase (.env).'
    );
  }

  const cleanEmail = email.trim().toLowerCase();
  const supabase = getSupabaseClient();

  const age = Math.min(99, Math.max(14, Math.round(parseNumericInput(profile.age, 28))));
  const weightKg = Math.min(350, Math.max(30, parseNumericInput(profile.weight, 75)));
  const heightCm = Math.min(250, Math.max(100, parseNumericInput(profile.height, 178)));
  const gender = normalizeGender(profile.gender);
  const goal = normalizeGoal(profile.fitnessGoal);
  const membership = normalizeMembership(profile.membershipTier);
  const themePreference = normalizeTheme(profile.themeMode);

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        full_name: profile.name.trim(),
        age,
        weight_kg: weightKg,
        height_cm: heightCm,
        gender,
        pronouns: profile.pronouns || (gender === 'Mujer' ? 'Ella' : gender === 'Otro' ? 'Elle' : 'Él'),
        fitness_goal: goal,
        membership_tier: membership,
        target_days: profile.targetDays || '5',
        target_weeks: profile.targetWeeks || '4',
        avatar_url: profile.avatarUri && /^https?:\/\//i.test(profile.avatarUri) ? profile.avatarUri : null,
        theme_preference: themePreference,
      },
    },
  });

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo crear la cuenta en Supabase.'));
  }

  if (!data.user) {
    throw new Error('Supabase Auth no devolvió el usuario creado.');
  }

  if (!data.session) {
    throw new Error(
      'Cuenta creada en Supabase. Por favor confirma tu correo electrónico para iniciar sesión.'
    );
  }

  let uploadedAvatarUrl: string | null = null;
  if (profile.avatarUri) {
    try {
      uploadedAvatarUrl = await uploadImageToSupabaseStorage('avatars', data.user.id, profile.avatarUri);
    } catch {
      uploadedAvatarUrl = /^https?:\/\//i.test(profile.avatarUri) ? profile.avatarUri : null;
    }
  }

  await supabase
    .from('profiles')
    .update({
      full_name: profile.name.trim().slice(0, 120),
      age,
      weight_kg: weightKg,
      height_cm: heightCm,
      gender,
      pronouns: profile.pronouns || (gender === 'Mujer' ? 'Ella' : gender === 'Otro' ? 'Elle' : 'Él'),
      fitness_goal: goal,
      membership_tier: membership,
      avatar_url: uploadedAvatarUrl,
      theme_preference: themePreference,
    })
    .eq('id', data.user.id);

  return await buildAccountFromSupabase(data.user.id, data.user.email || cleanEmail);
}

export async function loginAccount(email: string, password: string): Promise<UserAccount> {
  if (!isSupabaseConfigured()) {
    throw new SupabaseConfigurationError(
      'No se puede iniciar sesión: falta configurar Supabase (.env).'
    );
  }

  const cleanEmail = email.trim().toLowerCase();
  const supabase = getSupabaseClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error) {
    throw new Error(formatSupabaseErrorMessage(error, 'No se pudo iniciar sesión.'));
  }

  if (!data.user || !data.session) {
    throw new Error('No se recibió sesión activa de Supabase.');
  }

  return await buildAccountFromSupabase(data.user.id, data.user.email || cleanEmail);
}

export async function getCurrentUserWithStatus(): Promise<DataResult<UserAccount | null>> {
  if (!isSupabaseConfigured()) {
    return {
      data: null,
      source: 'error',
      errorMessage:
        'Supabase no está configurado en .env. Configura EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY.',
      isConnectionError: true,
      syncedAt: null,
    };
  }

  let sessionUserId: string | null = null;
  let sessionEmail = '';

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    const session = data.session;
    if (!session?.user) {
      return {
        data: null,
        source: 'empty',
        errorMessage: null,
        isConnectionError: false,
        syncedAt: null,
      };
    }

    sessionUserId = session.user.id;
    sessionEmail = session.user.email || '';

    const account = await buildAccountFromSupabase(sessionUserId, sessionEmail);
    return {
      data: account,
      source: 'supabase',
      errorMessage: null,
      isConnectionError: false,
      syncedAt: new Date().toISOString(),
    };
  } catch (err) {
    const isConnErr = isSupabaseConnectionError(err);
    if (isConnErr && sessionUserId) {
      const cached = await readScopedCache<UserAccount>(sessionUserId, 'account_snapshot');
      if (cached?.data) {
        return {
          data: cached.data,
          source: 'cache',
          errorMessage: `Modo sin conexión: mostrando copia local sincronizada (${cached.syncedAt.slice(0, 16).replace('T', ' ')}).`,
          isConnectionError: true,
          syncedAt: cached.syncedAt,
        };
      }
    }

    return {
      data: null,
      source: 'error',
      errorMessage: formatSupabaseErrorMessage(err),
      isConnectionError: isConnErr,
      syncedAt: null,
    };
  }
}

export async function getCurrentUser(): Promise<UserAccount | null> {
  const result = await getCurrentUserWithStatus();
  return result.data;
}

export async function updateCurrentUserProfile(
  userId: string,
  updatedProfile: Partial<UserProfile>
): Promise<UserAccount | null> {
  const supabase = getSupabaseClient();
  const payload: Record<string, unknown> = {};

  if (updatedProfile.name !== undefined) payload.full_name = updatedProfile.name.trim().slice(0, 120);
  if (updatedProfile.age !== undefined) {
    payload.age = Math.min(99, Math.max(14, Math.round(parseNumericInput(updatedProfile.age, 28))));
  }
  if (updatedProfile.weight !== undefined) {
    payload.weight_kg = Math.min(350, Math.max(30, parseNumericInput(updatedProfile.weight, 75)));
  }
  if (updatedProfile.height !== undefined) {
    payload.height_cm = Math.min(250, Math.max(100, parseNumericInput(updatedProfile.height, 178)));
  }
  if (updatedProfile.gender !== undefined) payload.gender = normalizeGender(updatedProfile.gender);
  if (updatedProfile.pronouns !== undefined) payload.pronouns = updatedProfile.pronouns;
  if (updatedProfile.fitnessGoal !== undefined) payload.fitness_goal = normalizeGoal(updatedProfile.fitnessGoal);
  if (updatedProfile.membershipTier !== undefined) {
    payload.membership_tier = normalizeMembership(updatedProfile.membershipTier);
  }
  if (updatedProfile.themeMode !== undefined) {
    payload.theme_preference = normalizeTheme(updatedProfile.themeMode);
  }
  if (updatedProfile.avatarUri !== undefined) {
    if (updatedProfile.avatarUri === null) {
      payload.avatar_url = null;
    } else if (!/^https?:\/\//i.test(updatedProfile.avatarUri)) {
      payload.avatar_url = await uploadImageToSupabaseStorage('avatars', userId, updatedProfile.avatarUri);
    } else {
      payload.avatar_url = updatedProfile.avatarUri;
    }
  }

  if (Object.keys(payload).length > 0) {
    const { error } = await supabase.from('profiles').update(payload).eq('id', userId);
    if (error) {
      throw new Error(formatSupabaseErrorMessage(error, 'No se pudo actualizar el perfil en Supabase.'));
    }
  }

  if (updatedProfile.targetDays !== undefined || updatedProfile.targetWeeks !== undefined) {
    await supabase.auth.updateUser({
      data: {
        ...(updatedProfile.targetDays !== undefined ? { target_days: updatedProfile.targetDays } : {}),
        ...(updatedProfile.targetWeeks !== undefined ? { target_weeks: updatedProfile.targetWeeks } : {}),
      },
    });
  }

  if (updatedProfile.bodyComposition) {
    const { data: currentProfile } = await supabase
      .from('profiles')
      .select('weight_kg, height_cm')
      .eq('id', userId)
      .maybeSingle();

    const w = parseNumericInput(updatedProfile.weight ?? currentProfile?.weight_kg, 75);
    const h = parseNumericInput(updatedProfile.height ?? currentProfile?.height_cm, 178);
    const bmiResult = calculateBMI(w, h);
    await saveBodyCompositionRecord(userId, updatedProfile.bodyComposition, bmiResult.bmi);
  }

  const { data: userRes } = await supabase.auth.getUser();
  return await buildAccountFromSupabase(userId, userRes.user?.email || '');
}

export async function updateCurrentUserProgress(
  userId: string,
  updatedProgress: Partial<UserFitnessProgress>
): Promise<UserAccount | null> {
  const supabase = getSupabaseClient();
  const today = getLocalDateISO();

  if (updatedProgress.waterMilliliters !== undefined) {
    await upsertDailyWaterIntake(userId, updatedProgress.waterMilliliters, today);
  }

  if (updatedProgress.minutesTrained !== undefined && updatedProgress.minutesTrained >= 5) {
    await logWorkoutSessionForToday(
      userId,
      updatedProgress.minutesTrained,
      updatedProgress.lastCompletedWorkoutDate || today
    );
  }

  const { data: userRes } = await supabase.auth.getUser();
  return await buildAccountFromSupabase(userId, userRes.user?.email || '');
}

export async function addCustomExercise(
  userId: string,
  exercise: CustomExercise
): Promise<CustomExercise[]> {
  const account = await getCurrentUser();
  const gender: Gender = account?.profile.gender ?? 'Hombre';
  const goal: FitnessGoal = account?.profile.fitnessGoal ?? 'Aumentar masa';

  await createCustomExerciseInSupabase(userId, gender, goal, exercise);
  const refreshed = await fetchExercisesForUser(userId, gender, goal);
  return refreshed.data.filter((ex) => ex.isCustom).map(mapRoutineToCustomExercise);
}

export async function getCustomExercises(userId: string): Promise<CustomExercise[]> {
  const account = await getCurrentUser();
  const gender: Gender = account?.profile.gender ?? 'Hombre';
  const goal: FitnessGoal = account?.profile.fitnessGoal ?? 'Aumentar masa';
  const res = await fetchExercisesForUser(userId, gender, goal);
  return res.data.filter((ex) => ex.isCustom).map(mapRoutineToCustomExercise);
}

export async function addCustomMeal(
  userId: string,
  meal: MealRecipe
): Promise<MealRecipe[]> {
  const account = await getCurrentUser();
  const goal: FitnessGoal = account?.profile.fitnessGoal ?? 'Aumentar masa';

  await createCustomMealInSupabase(userId, goal, meal);
  const refreshed = await fetchMealsForUser(userId, goal);
  return refreshed.data.meals.filter((m) => m.isCustom);
}

export async function getCustomMeals(userId: string): Promise<MealRecipe[]> {
  const account = await getCurrentUser();
  const goal: FitnessGoal = account?.profile.fitnessGoal ?? 'Aumentar masa';
  const res = await fetchMealsForUser(userId, goal);
  return res.data.meals.filter((m) => m.isCustom);
}

export async function updateUserPassword(
  _userId: string,
  currentPass: string,
  newPass: string
): Promise<{ success: boolean; message: string }> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      message: 'Supabase no está configurado en este entorno (.env).',
    };
  }

  if (!newPass || newPass.trim().length < 6) {
    return {
      success: false,
      message: 'La nueva contraseña debe tener al menos 6 caracteres.',
    };
  }

  try {
    const supabase = getSupabaseClient();
    const { data: userRes, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userRes.user?.email) {
      return {
        success: false,
        message: 'Tu sesión expiró. Inicia sesión nuevamente antes de cambiar la contraseña.',
      };
    }

    const { error: verifyErr } = await supabase.auth.signInWithPassword({
      email: userRes.user.email,
      password: currentPass,
    });

    if (verifyErr) {
      return {
        success: false,
        message: 'La contraseña actual no es correcta.',
      };
    }

    const { error: updateErr } = await supabase.auth.updateUser({
      password: newPass.trim(),
    });

    if (updateErr) {
      return {
        success: false,
        message: formatSupabaseErrorMessage(updateErr, 'No se pudo actualizar la contraseña.'),
      };
    }

    return {
      success: true,
      message: 'Contraseña actualizada correctamente en Supabase Auth.',
    };
  } catch (err) {
    return {
      success: false,
      message: formatSupabaseErrorMessage(err, 'Error al conectar con Supabase Auth.'),
    };
  }
}

export async function logoutAccount(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = getSupabaseClient();
    const { data } = await supabase.auth.getUser();
    const userId = data.user?.id;
    await supabase.auth.signOut();
    if (userId) {
      await clearUserCaches(userId);
      await clearSqliteUserCache(userId);
    }
  } catch (err) {
    console.warn('[FitLife Auth] Error cerrando sesión en Supabase:', err);
  }
}
