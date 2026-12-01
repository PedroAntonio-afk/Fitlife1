import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthSession, CustomExercise, MealRecipe, UserAccount, UserFitnessProgress, UserProfile } from '@/types/auth';
import { backupUserToSqlite } from '@/services/database';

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
    // Respaldo en SQLite para durabilidad ante cierres inesperados
    for (const u of users) {
      backupUserToSqlite(u).catch(() => {});
    }
  } catch (error) {
    console.error('Error al guardar la lista de usuarios en AsyncStorage:', error);
    throw new Error('No se pudo guardar la información del usuario');
  }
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
  const normalizedEmail = email.trim().toLowerCase();
  const users = await getAllUsers();

  const userExists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
  if (userExists) {
    throw new Error('Ya existe una cuenta registrada con este correo electrónico.');
  }

  const now = new Date();
  const createdAtIso = now.toISOString();
  const memberSinceFormatted = profile.memberSince || formatMemberSinceDate(now);

  const newAccount: UserAccount = {
    id: `fit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    email: normalizedEmail,
    password: password.trim(),
    createdAt: createdAtIso,
    profile: {
      ...profile,
      membershipTier: profile.membershipTier || 'Básico',
      memberSince: memberSinceFormatted,
    },
    progress: DEFAULT_INITIAL_PROGRESS,
    customExercises: [],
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
  const normalizedEmail = email.trim().toLowerCase();
  const users = await getAllUsers();

  const account = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail && u.password === password.trim()
  );

  if (!account) {
    throw new Error('Correo o contraseña incorrectos. Verifica tus datos.');
  }

  // Garantizar que la cuenta tenga fecha de registro dinámica persistida
  if (!account.profile.memberSince) {
    account.profile.memberSince = formatMemberSinceDate(account.createdAt);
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

  // Si la cuenta registrada previamente no tenía memberSince, lo calculamos de createdAt y guardamos
  if (!currentUser.profile.memberSince) {
    currentUser.profile.memberSince = formatMemberSinceDate(currentUser.createdAt);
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
 * Actualiza la contraseña de la cuenta activa previa validación de la actual.
 */
export async function updateUserPassword(
  userId: string,
  currentPass: string,
  newPass: string
): Promise<{ success: boolean; message: string }> {
  try {
    const users = await getAllUsers();
    const userIndex = users.findIndex((u) => u.id === userId);

    if (userIndex === -1) {
      return { success: false, message: 'Usuario no encontrado.' };
    }

    if (users[userIndex].password !== currentPass.trim()) {
      return { success: false, message: 'La contraseña actual no es correcta.' };
    }

    users[userIndex].password = newPass.trim();
    await saveAllUsers(users);
    return { success: true, message: 'Contraseña actualizada con éxito.' };
  } catch (error) {
    console.error('Error al actualizar la contraseña:', error);
    return { success: false, message: 'No se pudo actualizar la contraseña.' };
  }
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
