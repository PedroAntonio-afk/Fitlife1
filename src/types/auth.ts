/**
 * Tipos e interfaces para el sistema de autenticación, perfil y fitness de FitLife
 */

export type MembershipTier = 'Básico' | 'Intermedio' | 'Pro';

export type Gender = 'Hombre' | 'Mujer' | 'Otro';

export type FitnessGoal = 'Aumentar masa' | 'Adelgazar' | 'Ganar fuerza';

export type ThemeMode = 'dark' | 'light';

export interface BodyComposition {
  muscleKg: number; // Masa muscular estimada (kg)
  fatPercentage: number; // Porcentaje de grasa corporal (%)
  focus: 'Músculo' | 'Grasa' | 'Recomposición'; // Enfoque actual de composición física
  lastLoggedDate?: string;
}

export interface UserProfile {
  name: string;
  age: string;
  weight: string; // en kg (30 - 350 kg)
  height: string; // en cm (100 - 250 cm)
  targetDays: string; // días meta por semana (ej. 5)
  targetWeeks: string; // semanas duración del plan
  avatarUri?: string | null;
  membershipTier: MembershipTier; // Plan de membresía seleccionado
  memberSince?: string; // Fecha legible de registro guardada en storage
  gender?: Gender; // Género: 'Hombre' | 'Mujer' | 'Otro'
  pronouns?: string; // Pronombres: 'Él', 'Ella', 'Elle' u otro
  themeMode?: ThemeMode; // 'dark' | 'light'
  fitnessGoal?: FitnessGoal; // 'Aumentar masa' | 'Adelgazar' | 'Ganar fuerza'
  bodyComposition?: BodyComposition; // Crecimiento de músculo vs grasa
}

export interface UserFitnessProgress {
  daysCompleted: number;
  minutesTrained: number;
  kcalBurned: number;
  waterMilliliters: number; // en mililitros limpios (ej. 250, 500, 750, 1000)
  lastCompletedWorkoutDate?: string | null; // fecha 'YYYY-MM-DD'
  completedMeals: {
    [mealId: string]: boolean;
  };
}

export interface CustomExercise {
  id: string;
  title: string;
  focus: string;
  minutes: string;
  sets?: number;
  reps?: string;
  isSuperset?: boolean;
  supersetNote?: string;
  caloriesBurned: number;
  description: string;
  imageUri: string;
  createdAt: string;
}

export interface MealRecipe {
  id: string; // 'desayuno' | 'almuerzo' | 'cena' o id generado 'meal_...'
  title: string;
  subtitle: string;
  time: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  image: string;
  ingredients: string[];
  steps: string[];
  isCustom?: boolean;
  category?: 'desayuno' | 'almuerzo' | 'cena' | 'snack';
}

export interface UserAccount {
  id: string; // identificador único del socio
  email: string;
  password: string; // clave almacenada localmente
  createdAt: string;
  profile: UserProfile;
  progress: UserFitnessProgress;
  customExercises?: CustomExercise[];
  customMeals?: MealRecipe[];
}

export interface AuthSession {
  userId: string;
  email: string;
  isLoggedIn: boolean;
  lastLogin: string;
}
