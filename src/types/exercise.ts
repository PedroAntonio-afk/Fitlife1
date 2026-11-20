export interface Exercise {
  id: string;
  title: string;
  details: string;
  image: string;
  focus: string;
}

export interface WeeklySession {
  id: string;
  title: string;
  focus: string;
}

export const DEFAULT_EXERCISES: Exercise[] = [
  {
    id: '1',
    title: 'Remo con barra (Basado en peso)',
    details: '4 series · 10 reps · Aprox. 320 kcal',
    image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=200&auto=format&fit=crop',
    focus: 'Espalda y Postura',
  },
  {
    id: '2',
    title: 'Press militar con mancuernas',
    details: '3 series · 12 reps · Aprox. 250 kcal',
    image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=200&auto=format&fit=crop',
    focus: 'Hombros y Estabilidad',
  },
  {
    id: '3',
    title: 'Sentadillas con peso libre',
    details: '4 series · 10 reps · Aprox. 400 kcal',
    image: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?q=80&w=200&auto=format&fit=crop',
    focus: 'Tren Inferior',
  },
];

export const DEFAULT_WEEKLY_SESSIONS: WeeklySession[] = [
  { id: 'w1', title: 'Sesión 1: Tren Superior y Fuerza', focus: 'Fuerza' },
  { id: 'w2', title: 'Sesión 2: Tren Inferior y Estabilidad', focus: 'Pierna' },
];
