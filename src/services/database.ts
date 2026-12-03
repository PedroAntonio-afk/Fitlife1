import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { UserAccount } from '@/types/auth';

const DB_NAME = 'fitlife.db';

export async function getDatabase() {
  if (Platform.OS === 'web') {
    return null;
  }
  return await SQLite.openDatabaseAsync(DB_NAME);
}

/**
 * Inicializa la tabla SQLite local usada únicamente como espejo de caché sin conexión
 * de los datos previamente sincronizados desde Supabase.
 */
export async function initDatabase(): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    const db = await getDatabase();
    if (!db) return;

    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS user_sync_cache (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT NOT NULL,
        profile_json TEXT NOT NULL,
        progress_json TEXT NOT NULL,
        synced_at TEXT NOT NULL
      );
    `);
  } catch (err) {
    console.warn('[FitLife Cache] No se pudo inicializar SQLite offline:', err);
  }
}

/**
 * Guarda una copia local sin conexión de la cuenta sincronizada desde Supabase.
 * Nunca se usa como fuente de verdad cuando hay red ni como fallback para datos no sincronizados.
 */
export async function backupUserToSqlite(account: UserAccount): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    const db = await getDatabase();
    if (!db) return;

    await initDatabase();

    await db.runAsync(
      `INSERT INTO user_sync_cache (id, email, profile_json, progress_json, synced_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         email = excluded.email,
         profile_json = excluded.profile_json,
         progress_json = excluded.progress_json,
         synced_at = excluded.synced_at`,
      [
        account.id,
        account.email,
        JSON.stringify(account.profile),
        JSON.stringify(account.progress),
        new Date().toISOString(),
      ]
    );
  } catch (err) {
    console.warn('[FitLife Cache] Error guardando copia local:', err);
  }
}

export async function clearSqliteUserCache(userId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const db = await getDatabase();
    if (!db) return;
    await db.runAsync('DELETE FROM user_sync_cache WHERE id = ?', [userId]);
  } catch {
    // Ignorar errores de limpieza en cache local
  }
}
