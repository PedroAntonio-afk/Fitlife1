export type MembershipTier = 'Básico' | 'Intermedio' | 'Pro' | 'PRO' | 'VIP';

export type Gender = 'Hombre' | 'Mujer' | 'Otro';

export type FitnessGoal = 'Aumentar masa' | 'Adelgazar' | 'Ganar fuerza';

export interface BodyComposition {
  muscleKg: number;
  fatPercentage: number;
  focus: 'Músculo' | 'Grasa' | 'Recomposición';
  lastLoggedDate: string;
}

export interface UserProfile {
  name: string;
  age: string;
  weight: string;
  height: string;
  targetDays: string;
  targetWeeks: string;
  avatarUri?: string | null;
  membershipTier?: MembershipTier;
  memberSince?: string;
  gender?: Gender;
  fitnessGoal?: FitnessGoal;
  bodyComposition?: BodyComposition;
}

export type CompletedMeals = Record<string, boolean>;

export interface UserFitnessProgress {
  daysCompleted: number;
  minutesTrained: number;
  kcalBurned: number;
  waterGlasses?: number;
  waterMilliliters?: number;
  completedMeals?: CompletedMeals;
  lastWorkoutDate?: string | null;
  lastCompletedWorkoutDate?: string | null;
}

export type UserProgress = UserFitnessProgress;

export interface AuthSession {
  userId: string;
  email: string;
  isLoggedIn: boolean;
  lastLogin: string;
}

export interface UserAccount {
  id: string;
  email: string;
  password?: string;
  createdAt?: string;
  profile: UserProfile;
  progress: UserFitnessProgress;
  customExercises?: CustomExercise[];
  customMeals?: MealRecipe[];
}

export interface CustomExercise {
  id: string;
  title: string;
  details?: string;
  focus: string;
  image?: string;
  minutes?: string;
  caloriesBurned?: number;
  description?: string;
  imageUri?: string;
  createdAt?: string;
}

export type MealCategory = 'desayuno' | 'almuerzo' | 'cena' | 'snack';

export interface MealRecipe {
  id: string;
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
  category?: MealCategory;
  isCustom?: boolean;
}
