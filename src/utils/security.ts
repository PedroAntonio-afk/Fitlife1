import { BANNED_WORDS } from '@/constants/bannedWords';

/**
 * Sanitiza una cadena eliminando espacios extras y caracteres potencialmente peligrosos.
 */
export function sanitizeText(input: string): string {
  if (!input) return '';
  return input
    .trim()
    .replace(/[<>]/g, '') // Previene inyección básica de etiquetas HTML / scripts
    .slice(0, 100);       // Limita longitud para evitar desbordamientos
}

/**
 * Valida un correo electrónico según formato estándar RFC-5322 simplificado.
 */
export function validateEmail(email: string): string | null {
  const sanitized = email.trim();
  if (!sanitized) {
    return 'El correo electrónico es obligatorio.';
  }
  if (sanitized.length > 80) {
    return 'El correo es demasiado largo (máximo 80 caracteres).';
  }
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(sanitized)) {
    return 'Por favor ingresa un formato de correo electrónico válido (ej. usuario@dominio.com).';
  }
  return null;
}

/**
 * Valida una contraseña para asegurar longitud y complejidad básica.
 */
export function validatePassword(password: string): string | null {
  if (!password || password.trim() === '') {
    return 'La contraseña no puede estar vacía.';
  }
  if (password.length < 6) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (password.length > 64) {
    return 'La contraseña no puede superar los 64 caracteres.';
  }
  return null;
}

export interface UserNameValidation {
  isValid: boolean;
  error: string | null;
}

/**
 * Valida el nombre de usuario verificando límites de tamaño, caracteres permitidos
 * y ausencia de palabras prohibidas u ofensivas.
 */
export function validateUserName(name: string): UserNameValidation {
  const sanitized = sanitizeText(name);
  if (!sanitized) {
    return { isValid: false, error: 'El nombre de usuario es obligatorio.' };
  }
  if (sanitized.length < 2) {
    return { isValid: false, error: 'El nombre debe tener al menos 2 caracteres.' };
  }
  if (sanitized.length > 40) {
    return { isValid: false, error: 'El nombre no puede superar los 40 caracteres.' };
  }

  // Comprobar palabras prohibidas
  const normalizedWords = sanitized
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/\s+/);

  for (const word of normalizedWords) {
    if (BANNED_WORDS.includes(word)) {
      return { isValid: false, error: 'El nombre contiene lenguaje inapropiado o términos no permitidos.' };
    }
  }

  // Permitir letras, espacios, apóstrofes y acentos comunes
  const validNameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/;
  if (!validNameRegex.test(sanitized)) {
    return { isValid: false, error: 'El nombre solo debe contener letras y espacios (sin números ni símbolos especiales).' };
  }

  return { isValid: true, error: null };
}

export interface MetricValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Valida las métricas corporales del perfil garantizando rangos fisiológicos coherentes.
 */
export function validateUserMetrics(
  age: string,
  weight: string,
  height: string
): MetricValidationResult {
  const errors: string[] = [];

  const ageNum = parseInt(age, 10);
  if (isNaN(ageNum) || ageNum < 14 || ageNum > 100) {
    errors.push('La edad debe ser un número entero entre 14 y 100 años.');
  }

  const weightNum = parseFloat(weight);
  if (isNaN(weightNum) || weightNum < 30 || weightNum > 300) {
    errors.push('El peso debe estar entre 30 kg y 300 kg.');
  }

  const heightNum = parseFloat(height);
  if (isNaN(heightNum) || heightNum < 100 || heightNum > 250) {
    errors.push('La altura debe estar entre 100 cm y 250 cm.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Valida la creación de un nuevo ejercicio personalizado.
 */
export function validateExerciseInput(
  title: string,
  focus: string,
  minutes: string
): MetricValidationResult {
  const errors: string[] = [];
  const cleanTitle = sanitizeText(title);
  const cleanFocus = sanitizeText(focus);

  if (!cleanTitle || cleanTitle.length < 3) {
    errors.push('El título del ejercicio debe tener al menos 3 caracteres.');
  }
  if (cleanTitle.length > 50) {
    errors.push('El título no puede superar los 50 caracteres.');
  }

  // Comprobar palabras prohibidas en el título del ejercicio
  const words = cleanTitle
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/\s+/);
  for (const w of words) {
    if (BANNED_WORDS.includes(w)) {
      errors.push('El título contiene términos inapropiados.');
      break;
    }
  }

  if (!cleanFocus || cleanFocus.length < 2) {
    errors.push('El grupo muscular debe tener al menos 2 caracteres.');
  }

  const minsNum = parseInt(minutes, 10);
  if (isNaN(minsNum) || minsNum < 5 || minsNum > 240) {
    errors.push('La duración debe ser entre 5 y 240 minutos.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
