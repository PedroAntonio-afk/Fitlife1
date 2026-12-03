import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js';
import { AppState, type AppStateStatus, Platform } from 'react-native';

export interface SupabaseConfigStatus {
  url: string;
  anonKey: string;
  isConfigured: boolean;
  configError: string | null;
}

export class SupabaseConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SupabaseConfigurationError';
  }
}

const PLACEHOLDER_FRAGMENTS = [
  'tu-proyecto',
  'your-project',
  'tu_proyecto',
  'tu_clave',
  'your-anon-key',
  'your-supabase',
  'placeholder',
  'changeme',
];

function looksLikePlaceholder(value: string): boolean {
  const lower = value.toLowerCase();
  return PLACEHOLDER_FRAGMENTS.some((fragment) => lower.includes(fragment));
}

export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const url = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
  const anonKey = (
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    ''
  ).trim();

  if (!url || !anonKey) {
    return {
      url,
      anonKey,
      isConfigured: false,
      configError:
        'Falta configurar EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en el archivo .env local.',
    };
  }

  if (looksLikePlaceholder(url) || looksLikePlaceholder(anonKey)) {
    return {
      url,
      anonKey,
      isConfigured: false,
      configError:
        'Las variables de Supabase en .env todavía tienen valores de ejemplo. Reemplázalas con la URL y la anon key de tu proyecto.',
    };
  }

  if (!/^https?:\/\/.+/i.test(url)) {
    return {
      url,
      anonKey,
      isConfigured: false,
      configError:
        'EXPO_PUBLIC_SUPABASE_URL debe ser una URL válida (por ejemplo, https://xxxxxxxx.supabase.co).',
    };
  }

  return {
    url,
    anonKey,
    isConfigured: true,
    configError: null,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfigStatus().isConfigured;
}

export function getSupabaseConfigError(): string | null {
  return getSupabaseConfigStatus().configError;
}

/**
 * Adaptador de almacenamiento seguro para React Native, Web y SSR de Expo Router.
 * En Node/SSR (`typeof window === 'undefined'`), no intenta acceder a AsyncStorage nativo.
 */
const safeStorageAdapter: SupportedStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return null;
    }
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return;
    }
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // Silenciar errores de escritura en almacenamiento local de sesión
    }
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return;
    }
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // Silenciar errores de borrado en almacenamiento local de sesión
    }
  },
};

let cachedClient: SupabaseClient | null = null;
let cachedConfigSignature = '';
let appStateSubscriptionAttached = false;

export function getSupabaseClient(): SupabaseClient {
  const status = getSupabaseConfigStatus();
  if (!status.isConfigured) {
    throw new SupabaseConfigurationError(
      status.configError ?? 'Supabase no está configurado en este entorno.'
    );
  }

  const signature = `${status.url}::${status.anonKey}`;
  if (!cachedClient || cachedConfigSignature !== signature) {
    cachedClient = createClient(status.url, status.anonKey, {
      auth: {
        storage: safeStorageAdapter,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
    cachedConfigSignature = signature;

    if (!appStateSubscriptionAttached && Platform.OS !== 'web') {
      appStateSubscriptionAttached = true;
      AppState.addEventListener('change', (nextState: AppStateStatus) => {
        if (!cachedClient) return;
        if (nextState === 'active') {
          cachedClient.auth.startAutoRefresh();
        } else {
          cachedClient.auth.stopAutoRefresh();
        }
      });
    }
  }

  return cachedClient;
}

export function isSupabaseConnectionError(error: unknown): boolean {
  if (!error) return false;
  if (error instanceof SupabaseConfigurationError) return true;

  const message =
    typeof error === 'string'
      ? error
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message?: unknown }).message ?? '')
        : '';

  const lower = message.toLowerCase();
  return (
    lower.includes('network request failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('fetch failed') ||
    lower.includes('networkerror') ||
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('unable to resolve host') ||
    lower.includes('offline') ||
    lower.includes('sin conexión') ||
    lower.includes('no está configurado')
  );
}

export function formatSupabaseErrorMessage(
  error: unknown,
  fallback = 'No se pudo conectar con el servidor de Supabase.'
): string {
  if (error instanceof SupabaseConfigurationError) {
    return error.message;
  }
  if (isSupabaseConnectionError(error)) {
    return 'Error de conexión con Supabase. Verifica tu internet o la configuración del proyecto (.env).';
  }
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const raw = String((error as { message?: unknown }).message ?? '').trim();
    if (raw) {
      const lower = raw.toLowerCase();
      if (lower.includes('invalid login credentials')) {
        return 'Correo electrónico o contraseña incorrectos.';
      }
      if (lower.includes('email not confirmed')) {
        return 'Debes confirmar tu correo electrónico antes de iniciar sesión (o desactiva confirmación en Supabase Auth).';
      }
      if (lower.includes('user already registered') || lower.includes('already been registered')) {
        return 'Ya existe una cuenta registrada con ese correo electrónico.';
      }
      if (lower.includes('password should be at least')) {
        return 'La contraseña debe tener al menos 6 caracteres.';
      }
      return raw;
    }
  }
  return fallback;
}
