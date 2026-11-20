export type MembershipTier = 'Básico' | 'PRO' | 'VIP';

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
}

export interface CompletedMeals {
  desayuno: boolean;
  almuerzo: boolean;
  cena: boolean;
}

export interface UserProgress {
  daysCompleted: number;
  minutesTrained: number;
  kcalBurned: number;
  waterGlasses: number;
  completedMeals?: CompletedMeals;
}

export interface UserAccount {
  id: string;
  email: string;
  profile: UserProfile;
  progress: UserProgress;
}

export interface CustomExercise {
  id: string;
  title: string;
  details: string;
  focus: string;
  image: string;
}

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
}
