import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserAccount, UserProfile, UserProgress, CustomExercise } from '@/types/auth';

const STORAGE_KEYS = {
  CURRENT_USER: '@gym_current_user',
  CUSTOM_EXERCISES: '@gym_custom_exercises',
};

export const DEFAULT_USER: UserAccount = {
  id: 'usr-default',
  email: 'alex@fitlife.com',
  profile: {
    name: 'Alex',
    age: '28',
    weight: '75',
    height: '178',
    targetDays: '4',
    targetWeeks: '4',
    avatarUri: null,
    membershipTier: 'PRO',
    memberSince: 'septiembre de 2026',
  },
  progress: {
    daysCompleted: 3,
    minutesTrained: 45,
    kcalBurned: 1655,
    waterGlasses: 6,
    completedMeals: {
      desayuno: true,
      almuerzo: true,
      cena: true,
    },
  },
};

export async function getCurrentUser(): Promise<UserAccount | null> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!data) {
      // Si es la primera vez que se abre la app, inicializamos con el usuario demo
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(DEFAULT_USER));
      return DEFAULT_USER;
    }
    return JSON.parse(data);
  } catch (error) {
    console.error('Error al obtener usuario actual:', error);
    return DEFAULT_USER;
  }
}

export async function updateCurrentUserProfile(
  userId: string,
  updatedFields: Partial<UserProfile>
): Promise<void> {
  try {
    const user = await getCurrentUser();
    if (!user) return;
    const updatedUser: UserAccount = {
      ...user,
      profile: {
        ...user.profile,
        ...updatedFields,
      },
    };
    await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
  } catch (error) {
    console.error('Error al actualizar perfil:', error);
  }
}

export async function updateCurrentUserProgress(
  userId: string,
  updatedFields: Partial<UserProgress>
): Promise<void> {
  try {
    const user = await getCurrentUser();
    if (!user) return;
    const updatedUser: UserAccount = {
      ...user,
      progress: {
        ...user.progress,
        ...updatedFields,
      },
    };
    await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
  } catch (error) {
    console.error('Error al actualizar progreso:', error);
  }
}

export async function logoutAccount(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  } catch (error) {
    console.error('Error al cerrar sesión:', error);
  }
}

export async function loginAccount(email: string = 'alex@fitlife.com'): Promise<UserAccount> {
  const user: UserAccount = {
    ...DEFAULT_USER,
    email,
  };
  await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  return user;
}

export async function getCustomExercises(): Promise<CustomExercise[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CUSTOM_EXERCISES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error al obtener biblioteca de ejercicios:', error);
    return [];
  }
}

export async function addCustomExercise(exercise: CustomExercise): Promise<void> {
  try {
    const current = await getCustomExercises();
    const updated = [exercise, ...current];
    await AsyncStorage.setItem(STORAGE_KEYS.CUSTOM_EXERCISES, JSON.stringify(updated));
  } catch (error) {
    console.error('Error al agregar ejercicio:', error);
  }
}

export async function clearAllGymStorage(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([STORAGE_KEYS.CURRENT_USER, STORAGE_KEYS.CUSTOM_EXERCISES]);
  } catch (error) {
    console.error('Error limpiando almacenamiento:', error);
  }
}

export function formatMemberSinceDate(date: Date = new Date()): string {
  const months = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];
  return `${months[date.getMonth()]} de ${date.getFullYear()}`;
}
