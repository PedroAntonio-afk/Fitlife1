/**
 * Módulo de Cálculos de Salud y Fórmulas Antropométricas — FitLife
 * Basado en las recomendaciones de la Organización Mundial de la Salud (OMS).
 */

import { FitnessGoal, Gender } from '@/types/auth';

/**
 * Límites de seguridad biológica y antropométrica
 */
export const HEALTH_BOUNDS = {
  MIN_WEIGHT_KG: 30,
  MAX_WEIGHT_KG: 350,
  MIN_HEIGHT_CM: 100,
  MAX_HEIGHT_CM: 250,
  MIN_AGE: 14,
  MAX_AGE: 99,
  MIN_CALORIES: 1200,
  MAX_CALORIES: 4800,
};

/**
 * Asegura que el peso se mantenga dentro de un rango realista
 */
export function clampWeight(weightKg: number): number {
  if (isNaN(weightKg)) return 70;
  return Math.max(HEALTH_BOUNDS.MIN_WEIGHT_KG, Math.min(HEALTH_BOUNDS.MAX_WEIGHT_KG, weightKg));
}

/**
 * Asegura que la altura se mantenga dentro de un rango realista (en cm)
 */
export function clampHeight(heightCm: number): number {
  if (isNaN(heightCm)) return 175;
  return Math.max(HEALTH_BOUNDS.MIN_HEIGHT_CM, Math.min(HEALTH_BOUNDS.MAX_HEIGHT_CM, heightCm));
}

/**
 * Asegura que la edad se mantenga dentro de un rango realista
 */
export function clampAge(ageYears: number): number {
  if (isNaN(ageYears)) return 28;
  return Math.max(HEALTH_BOUNDS.MIN_AGE, Math.min(HEALTH_BOUNDS.MAX_AGE, ageYears));
}

/**
 * 1. Cálculo de Índice de Masa Corporal (IMC):
 * Fórmula estándar: IMC = Peso (kg) / [Estatura (m)]^2
 */
export function calculateBMI(weightKg: number, heightCm: number): {
  bmi: number;
  category: 'Bajo peso' | 'Normal' | 'Sobrepeso' | 'Obesidad';
  color: string;
  description: string;
} {
  const safeWeight = clampWeight(weightKg);
  const safeHeightM = clampHeight(heightCm) / 100;

  const rawBmi = safeWeight / (safeHeightM * safeHeightM);
  const bmi = Number(rawBmi.toFixed(1));

  if (bmi < 18.5) {
    return {
      bmi,
      category: 'Bajo peso',
      color: '#38BDF8',
      description: 'Por debajo del rango recomendado por la OMS. Se sugiere superávit calórico nutritivo.',
    };
  } else if (bmi < 25.0) {
    return {
      bmi,
      category: 'Normal',
      color: '#A3E635',
      description: 'Peso saludable y equilibrado según los parámetros de la OMS.',
    };
  } else if (bmi < 30.0) {
    return {
      bmi,
      category: 'Sobrepeso',
      color: '#F59E0B',
      description: 'Ligero exceso de masa corporal. Ideal para recomposición física o déficit moderado.',
    };
  } else {
    return {
      bmi,
      category: 'Obesidad',
      color: '#EF4444',
      description: 'Por encima del rango óptimo. Se recomienda plan cardiovascular y nutrición guiada.',
    };
  }
}

/**
 * 2. Cálculo de Porcentaje de Grasa Corporal (Fórmula para adultos de Deurenberg et al.):
 * % Grasa = (1.20 × IMC) + (0.23 × Edad) - (10.8 × Sexo) - 5.4
 * Sexo: 1 para Hombre, 0 para Mujer, 0.5 para Otro.
 */
export function calculateBodyFatPercentage(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  gender: Gender
): {
  fatPercentage: number;
  category: 'Esencial' | 'Atlético' | 'Fitness' | 'Aceptable' | 'Elevado';
  color: string;
  explanation: string;
} {
  const { bmi } = calculateBMI(weightKg, heightCm);
  const safeAge = clampAge(ageYears);

  let sexFactor = 1.0;
  if (gender === 'Mujer') sexFactor = 0.0;
  else if (gender === 'Otro') sexFactor = 0.5;

  const rawFat = 1.2 * bmi + 0.23 * safeAge - 10.8 * sexFactor - 5.4;
  const fatPercentage = Math.max(3, Math.min(65, Number(rawFat.toFixed(1))));

  let category: 'Esencial' | 'Atlético' | 'Fitness' | 'Aceptable' | 'Elevado' = 'Fitness';
  let color = '#A3E635';

  if (gender === 'Hombre') {
    if (fatPercentage < 6) {
      category = 'Esencial';
      color = '#38BDF8';
    } else if (fatPercentage <= 13) {
      category = 'Atlético';
      color = '#A3E635';
    } else if (fatPercentage <= 17) {
      category = 'Fitness';
      color = '#A3E635';
    } else if (fatPercentage <= 24) {
      category = 'Aceptable';
      color = '#F59E0B';
    } else {
      category = 'Elevado';
      color = '#EF4444';
    }
  } else {
    // Mujer u Otro
    if (fatPercentage < 14) {
      category = 'Esencial';
      color = '#38BDF8';
    } else if (fatPercentage <= 20) {
      category = 'Atlético';
      color = '#A3E635';
    } else if (fatPercentage <= 24) {
      category = 'Fitness';
      color = '#A3E635';
    } else if (fatPercentage <= 31) {
      category = 'Aceptable';
      color = '#F59E0B';
    } else {
      category = 'Elevado';
      color = '#EF4444';
    }
  }

  return {
    fatPercentage,
    category,
    color,
    explanation:
      'A diferencia del IMC (que mide la relación peso/talla sin distinguir tejido magro), este porcentaje estima el tejido adiposo corporal según tu edad y sexo biológico.',
  };
}

/**
 * 3. Requerimientos Calóricos Diarios y Macros según OMS & Enfoque Deportivo
 */
export function calculateOmsNutritionTargets(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  gender: Gender,
  goal: FitnessGoal,
  focusComposition: 'Músculo' | 'Grasa' | 'Recomposición' = 'Músculo'
) {
  const safeWeight = clampWeight(weightKg);
  const safeHeight = clampHeight(heightCm);
  const safeAge = clampAge(ageYears);

  // Fórmula Mifflin-St Jeor recomendada para Tasa Metabólica Basal (BMR)
  let bmr = 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge;
  if (gender === 'Hombre') bmr += 5;
  else if (gender === 'Mujer') bmr -= 161;
  else bmr -= 78;

  // Modificador por composición
  if (focusComposition === 'Músculo') bmr += 80;
  else if (focusComposition === 'Grasa') bmr -= 50;

  // Factor de actividad moderada para gimnasio regular (1.35x)
  let maintenanceCalories = Math.round(bmr * 1.35);

  // Ajuste según el objetivo físico
  let targetCalories = maintenanceCalories;
  if (goal === 'Aumentar masa') {
    targetCalories += 380; // Superávit anabólico moderado
  } else if (goal === 'Adelgazar') {
    targetCalories -= 420; // Déficit seguro recomendado por OMS
  } else if (goal === 'Ganar fuerza') {
    targetCalories += 150; // Superávit leve para recuperación neural
  }

  const dailyKcal = Math.max(HEALTH_BOUNDS.MIN_CALORIES, Math.min(HEALTH_BOUNDS.MAX_CALORIES, targetCalories));

  // Proteína recomendada (g por kg de peso corporal)
  const proteinMultiplier = goal === 'Aumentar masa' ? 2.1 : goal === 'Ganar fuerza' ? 1.9 : 1.7;
  const proteinGrams = Math.min(320, Math.round(safeWeight * proteinMultiplier));

  // Grasas saludables (25% del total de calorías)
  const fatGrams = Math.min(160, Math.round((dailyKcal * 0.25) / 9));

  // Carbohidratos (el resto calórico, 4 kcal por gramo)
  const remainingKcal = Math.max(300, dailyKcal - proteinGrams * 4 - fatGrams * 9);
  const carbsGrams = Math.min(550, Math.round(remainingKcal / 4));

  // Recomendación hídrica (ml por kg)
  const waterFactor = gender === 'Hombre' ? 35 : gender === 'Mujer' ? 31 : 33;
  const targetWaterLiters = Math.max(2.0, Math.min(5.0, Number(((safeWeight * waterFactor) / 1000).toFixed(1))));

  return {
    dailyKcal,
    proteinGrams,
    carbsGrams,
    fatGrams,
    targetWaterLiters,
  };
}
