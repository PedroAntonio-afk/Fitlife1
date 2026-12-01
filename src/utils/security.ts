/**
 * Módulo de validaciones de seguridad para FitLife
 * Incluye filtro de groserías para nombres y verificación estricta de contraseñas.
 */

// Lista de palabras no permitidas / altisonantes en español e inglés
const PROFANITY_LIST = [
  'puto', 'puta', 'mierda', 'estupido', 'estupida', 'idiota', 'cabron', 'cabrona',
  'pendejo', 'pendeja', 'chinga', 'chingado', 'chingada', 'imbecil', 'verga',
  'pinche', 'culero', 'culera', 'maricon', 'joto', 'cagon', 'cagona', 'huevon',
  'huevona', 'bastardo', 'bastarda', 'gilipollas', 'boludo', 'boluda', 'pelotudo',
  'pelotuda', 'concha', 'choto', 'chota', 'malparido', 'malparida', 'gonorrea',
  'coño', 'culo', 'pene', 'vagina', 'vulva', 'testiculo', 'teta', 'tetas',
  'fuck', 'fucker', 'fucking', 'shit', 'shitty', 'bitch', 'asshole', 'dick',
  'cunt', 'slut', 'whore', 'pussy', 'cock', 'bastard', 'motherfucker'
];

/**
 * Valida que un nombre no contenga palabras altisonantes, no esté vacío
 * y tenga formato de caracteres alfabéticos válido.
 */
export function validateUserName(name: string): { isValid: boolean; error?: string } {
  if (!name || !name.trim()) {
    return { isValid: false, error: 'El nombre completo no puede estar vacío.' };
  }

  const cleanName = name.trim();

  if (cleanName.length < 2) {
    return { isValid: false, error: 'El nombre debe tener al menos 2 caracteres.' };
  }

  // Normalizar acentos y pasar a minúsculas para comparar
  const words = cleanName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/\s+/);

  for (const word of words) {
    if (PROFANITY_LIST.includes(word)) {
      return {
        isValid: false,
        error: 'El nombre contiene lenguaje inapropiado o no permitido. Por favor usa un nombre respetuoso.',
      };
    }
  }

  // Permitir letras, acentos y espacios
  const validLettersRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
  if (!validLettersRegex.test(cleanName)) {
    return {
      isValid: false,
      error: 'El nombre solo debe incluir letras y espacios (sin números ni símbolos especiales).',
    };
  }

  return { isValid: true };
}

/**
 * Valida que la contraseña cumpla los estándares de seguridad:
 * - Mínimo 8 caracteres
 * - Contener al menos una letra
 * - Contener al menos un número o símbolo distintivo
 */
export function validatePassword(password: string): { isValid: boolean; error?: string } {
  if (!password || password.length < 8) {
    return {
      isValid: false,
      error: 'La contraseña debe tener un mínimo de 8 caracteres.',
    };
  }

  const hasLetter = /[A-Za-z]/.test(password);
  if (!hasLetter) {
    return {
      isValid: false,
      error: 'La contraseña debe incluir al menos una letra.',
    };
  }

  const hasNumberOrSymbol = /[\d!@#$%^&*(),.?":{}|<>\-_]/.test(password);
  if (!hasNumberOrSymbol) {
    return {
      isValid: false,
      error: 'La contraseña debe incluir al menos un número o símbolo distintivo.',
    };
  }

  return { isValid: true };
}
