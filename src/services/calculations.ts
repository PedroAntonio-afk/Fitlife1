import { BANNED_WORDS } from '@/constants/bannedWords';
import { MacroNutrients } from '@/types/nutrition';

/**
 * Valida el nombre de usuario verificando que no esté vacío,
 * no contenga términos ofensivos y solo contenga letras y espacios.
 */
export function validateUserName(name: string): string | null {
  if (!name || name.trim() === '') {
    return 'El nombre no puede estar vacío.';
  }

  const words = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/\s+/);

  for (const word of words) {
    if (BANNED_WORDS.includes(word)) {
      return 'El nombre contiene términos restringidos o lenguaje no permitido.';
    }
  }

  const validNameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
  if (!validNameRegex.test(name)) {
    return 'El nombre solo debe contener letras y espacios (sin números ni símbolos).';
  }

  return null;
}

/**
 * Calcula los macronutrientes y calorías recomendadas basándose
 * en el peso, la altura y la evolución del entrenamiento.
 */
export function calculateMacros(
  weight: number,
  height: number,
  progressDays: number
): MacroNutrients {
  const safeWeight = weight > 0 ? weight : 70;
  const safeHeight = height > 0 ? height : 170;
  const safeDays = Math.max(0, progressDays);

  // Fórmula Mifflin-St Jeor adaptada
  const baseKcal = Math.round(10 * safeWeight + 6.25 * safeHeight - 5 * 25 + 500);
  const progressBonus = safeDays * 25;
  const kcal = baseKcal + progressBonus;

  const protein = Math.round(safeWeight * (2.0 + safeDays * 0.02));
  const fat = Math.round(safeWeight * 0.9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));

  return { kcal, protein, carbs, fat };
}

/**
 * Calcula las calorías estimadas quemadas durante un ejercicio
 * según la duración en minutos y el peso del usuario.
 */
export function calculateExerciseBurn(weight: number, minutes: number): number {
  const safeWeight = weight > 0 ? weight : 70;
  const safeMinutes = minutes > 0 ? minutes : 30;
  return Math.round(safeMinutes * (safeWeight * 0.1));
}
