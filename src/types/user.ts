export interface UserProfile {
  name: string;
  age: string;
  weight: string;
  height: string;
  targetDays: string;
  targetWeeks: string;
  profileImage: string | null;
}

export interface UserProgress {
  days: number;
  mins: number;
  kcal: number;
  waterGlasses: number;
}

export const INITIAL_USER_PROFILE: UserProfile = {
  name: '',
  age: '',
  weight: '',
  height: '',
  targetDays: '4',
  targetWeeks: '4',
  profileImage: null,
};

export const INITIAL_USER_PROGRESS: UserProgress = {
  days: 0,
  mins: 0,
  kcal: 0,
  waterGlasses: 0,
};
