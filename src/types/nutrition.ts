export type MealType = 'desayuno' | 'almuerzo' | 'cena';

export interface CompletedMeals {
  desayuno: boolean;
  almuerzo: boolean;
  cena: boolean;
}

export interface MacroNutrients {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealItem {
  id: MealType;
  title: string;
  percentage: number;
  name: string;
  macrosDescription: string;
  image: string;
}

export const DEFAULT_MEALS: MealItem[] = [
  {
    id: 'desayuno',
    title: 'Desayuno Nutritivo',
    percentage: 0.25,
    name: 'Avena integral con plátano y nueces',
    macrosDescription: 'Fibra alta • Energía sostenida',
    image: 'https://images.unsplash.com/photo-1517673132405-a56a62b18caf?q=80&w=200&auto=format&fit=crop',
  },
  {
    id: 'almuerzo',
    title: 'Almuerzo Completo',
    percentage: 0.40,
    name: 'Pechuga de pollo, arroz y verduras al vapor',
    macrosDescription: 'Proteína magra • Vitaminas esenciales',
    image: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?q=80&w=200&auto=format&fit=crop',
  },
  {
    id: 'cena',
    title: 'Cena Ligera',
    percentage: 0.35,
    name: 'Salmón a la plancha con espárragos',
    macrosDescription: 'Omega-3 • Digestión ligera',
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=200&auto=format&fit=crop',
  },
];
