import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthSession, CustomExercise, MealRecipe, UserAccount, UserFitnessProgress, UserProfile } from '@/types/auth';

/**
 * Claves centralizadas de AsyncStorage para FitLife
 */
const STORAGE_KEYS = {
  USERS_LIST: '@fitlife_users_list',
  ACTIVE_SESSION: '@fitlife_active_session',
  CUSTOM_EXERCISES: '@fitlife_custom_exercises',
};

/**
 * Estado inicial de progreso de entrenamiento para nuevos usuarios.
 */
const DEFAULT_INITIAL_PROGRESS: UserFitnessProgress = {
  daysCompleted: 0,
  minutesTrained: 0,
  kcalBurned: 0,
  waterMilliliters: 0,
  lastCompletedWorkoutDate: null,
  completedMeals: {
    desayuno: false,
    almuerzo: false,
    cena: false,
  },
};

/**
 * Convierte una fecha (ISO o Date) al formato en español: "mes de año" (ej: "noviembre de 2026").
 */
export function formatMemberSinceDate(dateInput?: string | Date | null): string {
  const months = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];

  if (!dateInput) {
    const now = new Date();
    return `${months[now.getMonth()]} de ${now.getFullYear()}`;
  }

  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(d.getTime())) {
    return String(dateInput);
  }

  return `${months[d.getMonth()]} de ${d.getFullYear()}`;
}

/**
 * Obtiene la lista completa de todas las cuentas registradas en este dispositivo.
 */
export async function getAllUsers(): Promise<UserAccount[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.USERS_LIST);
    if (!raw) return [];
    return JSON.parse(raw) as UserAccount[];
  } catch (error) {
    console.error('Error al leer la lista de usuarios de AsyncStorage:', error);
    return [];
  }
}

/**
 * Guarda la lista de usuarios en AsyncStorage.
 */
async function saveAllUsers(users: UserAccount[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.USERS_LIST, JSON.stringify(users));
  } catch (error) {
    console.error('Error al guardar la lista de usuarios en AsyncStorage:', error);
    throw new Error('No se pudo guardar la información del usuario');
  }
}

/**
 * Construye los datos base iniciales del perfil para que coincidan con index.tsx.
 */
export function buildDefaultUserProfile(name: string, date: Date = new Date()): UserProfile {
  return {
    name,
    age: '28',
    weight: '75',
    height: '178',
    targetDays: '5',
    targetWeeks: '4',
    membershipTier: 'Básico',
    gender: 'Hombre',
    fitnessGoal: 'Aumentar masa',
    bodyComposition: {
      muscleKg: 35.0,
      fatPercentage: 17.5,
      focus: 'Músculo',
      lastLoggedDate: date.toISOString().split('T')[0],
    },
    memberSince: formatMemberSinceDate(date),
  };
}

/**
 * Garantiza que una cuenta existente tenga su perfil y fecha memberSince completos.
 * Devuelve true si la cuenta requirió reparación y debe guardarse.
 */
function ensureAccountProfile(account: UserAccount): boolean {
  if (!account.profile) {
    const fallbackName = account.email.split('@')[0] || 'Atleta';
    const createdDate = account.createdAt ? new Date(account.createdAt) : new Date();
    account.profile = buildDefaultUserProfile(fallbackName, createdDate);
    return true;
  }

  if (!account.profile.memberSince) {
    account.profile.memberSince = formatMemberSinceDate(account.createdAt);
    return true;
  }

  return false;
}

/**
 * Registra un nuevo usuario en AsyncStorage.
 * Valida que el email no esté repetido.
 */
export async function registerAccount(
  email: string,
  password: string,
  profile: UserProfile
): Promise<UserAccount> {
  const normalizedEmail = (email ?? '').trim().toLowerCase();
  const normalizedPassword = (password ?? '').trim();
  const users = await getAllUsers();

  const userExists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
  if (userExists) {
    throw new Error('Ya existe una cuenta registrada con este correo electrónico.');
  }

  const now = new Date();
  const createdAtIso = now.toISOString();
  const defaultProfile = buildDefaultUserProfile(normalizedEmail.split('@')[0] || 'Atleta', now);
  // Respaldo defensivo en caso de recibir un perfil nulo o incompleto
  const safeProfile: UserProfile = {
    ...defaultProfile,
    ...(profile ?? {}),
    membershipTier: profile?.membershipTier || defaultProfile.membershipTier,
    memberSince: profile?.memberSince || defaultProfile.memberSince,
  };

  const newAccount: UserAccount = {
    id: `fit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    email: normalizedEmail,
    password: normalizedPassword,
    createdAt: createdAtIso,
    profile: safeProfile,
    progress: DEFAULT_INITIAL_PROGRESS,
    customExercises: [],
    customMeals: [],
  };

  users.push(newAccount);
  await saveAllUsers(users);

  // Iniciar sesión automáticamente tras el registro
  await setActiveSession({
    userId: newAccount.id,
    email: newAccount.email,
    isLoggedIn: true,
    lastLogin: new Date().toISOString(),
  });

  return newAccount;
}

/**
 * Valida las credenciales e inicia sesión.
 */
export async function loginAccount(email: string, password: string): Promise<UserAccount> {
  const normalizedEmail = (email ?? '').trim().toLowerCase();
  const normalizedPassword = (password ?? '').trim();
  const users = await getAllUsers();

  const account = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail && (u.password ?? '') === normalizedPassword
  );

  if (!account) {
    throw new Error('Correo o contraseña incorrectos. Verifica tus datos.');
  }

  // Garantizar que la cuenta tenga perfil y fecha de registro dinámica persistida
  if (ensureAccountProfile(account)) {
    await saveAllUsers(users);
  }

  await setActiveSession({
    userId: account.id,
    email: account.email,
    isLoggedIn: true,
    lastLogin: new Date().toISOString(),
  });

  return account;
}

/**
 * Guarda los datos de la sesión activa actual en AsyncStorage.
 */
export async function setActiveSession(session: AuthSession): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(session));
  } catch (error) {
    console.error('Error al guardar la sesión activa:', error);
  }
}

/**
 * Obtiene la sesión activa (si existe) para saber si el usuario ya está autenticado al abrir la app.
 */
export async function getActiveSession(): Promise<AuthSession | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch (error) {
    console.error('Error al obtener la sesión activa:', error);
    return null;
  }
}

/**
 * Obtiene la cuenta completa del usuario actualmente logueado.
 */
export async function getCurrentUser(): Promise<UserAccount | null> {
  const session = await getActiveSession();
  if (!session || !session.isLoggedIn) return null;

  const users = await getAllUsers();
  const currentUser = users.find((u) => u.id === session.userId);
  if (!currentUser) return null;

  // Si la cuenta registrada previamente no tenía perfil o memberSince, lo reparamos y guardamos
  if (ensureAccountProfile(currentUser)) {
    saveAllUsers(users).catch((err) => console.log('Error actualizando memberSince:', err));
  }

  return currentUser;
}

/**
 * Actualiza el perfil antropométrico del usuario activo.
 */
export async function updateCurrentUserProfile(
  userId: string,
  updatedProfile: Partial<UserProfile>
): Promise<UserAccount | null> {
  const users = await getAllUsers();
  const userIndex = users.findIndex((u) => u.id === userId);

  if (userIndex === -1) return null;

  users[userIndex].profile = {
    ...users[userIndex].profile,
    ...updatedProfile,
  };

  await saveAllUsers(users);
  return users[userIndex];
}

/**
 * Actualiza el progreso de entrenamiento del usuario activo.
 */
export async function updateCurrentUserProgress(
  userId: string,
  updatedProgress: Partial<UserFitnessProgress>
): Promise<UserAccount | null> {
  const users = await getAllUsers();
  const userIndex = users.findIndex((u) => u.id === userId);

  if (userIndex === -1) return null;

  users[userIndex].progress = {
    ...users[userIndex].progress,
    ...updatedProgress,
  };

  await saveAllUsers(users);
  return users[userIndex];
}

/**
 * Guarda un ejercicio personalizado en la cuenta del usuario de forma persistente.
 */
export async function addCustomExercise(
  userId: string,
  exercise: CustomExercise
): Promise<CustomExercise[]> {
  const users = await getAllUsers();
  const userIndex = users.findIndex((u) => u.id === userId);

  if (userIndex === -1) return [];

  const existing = users[userIndex].customExercises || [];
  const updated = [exercise, ...existing];
  users[userIndex].customExercises = updated;

  await saveAllUsers(users);
  return updated;
}

/**
 * Obtiene los ejercicios personalizados guardados por el usuario.
 */
export async function getCustomExercises(userId: string): Promise<CustomExercise[]> {
  const users = await getAllUsers();
  const user = users.find((u) => u.id === userId);
  return user?.customExercises || [];
}

/**
 * Guarda una comida/receta personalizada en la cuenta del usuario de forma persistente.
 */
export async function addCustomMeal(
  userId: string,
  meal: MealRecipe
): Promise<MealRecipe[]> {
  const users = await getAllUsers();
  const userIndex = users.findIndex((u) => u.id === userId);

  if (userIndex === -1) return [];

  const existing = users[userIndex].customMeals || [];
  const updated = [meal, ...existing];
  users[userIndex].customMeals = updated;

  await saveAllUsers(users);
  return updated;
}

/**
 * Obtiene las comidas/recetas personalizadas guardadas por el usuario.
 */
export async function getCustomMeals(userId: string): Promise<MealRecipe[]> {
  const users = await getAllUsers();
  const user = users.find((u) => u.id === userId);
  return user?.customMeals || [];
}

/**
 * Cierra la sesión activa en el dispositivo.
 */
export async function logoutAccount(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
  } catch (error) {
    console.error('Error al cerrar sesión:', error);
  }
}

/**
 * Limpia todo el almacenamiento de la app (útil para pruebas o reinicio total).
 */
export async function clearAllGymStorage(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.USERS_LIST);
    await AsyncStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
    await AsyncStorage.removeItem(STORAGE_KEYS.CUSTOM_EXERCISES);
  } catch (error) {
    console.error('Error al limpiar el almacenamiento de la app:', error);
  }
}