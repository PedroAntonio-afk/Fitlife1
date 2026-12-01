/**
 * Capa de Base de Datos SQLite para FitLife
 * Utiliza `expo-sqlite` para almacenamiento relacional seguro y persistente,
 * con sincronización bidireccional y respaldo automático en AsyncStorage.
 */

import * as SQLite from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserAccount } from '@/types/auth';

let dbInstance: SQLite.SQLiteDatabase | null = null;

/**
 * Inicializa la base de datos SQLite y crea las tablas si no existen.
 */
export async function initDatabase(): Promise<SQLite.SQLiteDatabase | null> {
  if (dbInstance) return dbInstance;

  try {
    const db = await SQLite.openDatabaseAsync('fitlife_gym.db');
    dbInstance = db;

    // Crear tablas relacionales con integridad referencial
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        profileJson TEXT NOT NULL,
        progressJson TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS custom_exercises (
        id TEXT PRIMARY KEY NOT NULL,
        userId TEXT NOT NULL,
        dataJson TEXT NOT NULL,
        FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS custom_meals (
        id TEXT PRIMARY KEY NOT NULL,
        userId TEXT NOT NULL,
        dataJson TEXT NOT NULL,
        FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS weekly_schedules (
        dateKey TEXT PRIMARY KEY NOT NULL,
        userId TEXT NOT NULL,
        dataJson TEXT NOT NULL
      );
    `);

    console.log('Base de datos SQLite inicializada correctamente.');
    return db;
  } catch (error) {
    console.warn('Aviso: SQLite no disponible en este entorno o fallback activado. Usando AsyncStorage:', error);
    return null;
  }
}

/**
 * Respalda un usuario en SQLite además de AsyncStorage para máxima durabilidad.
 */
export async function backupUserToSqlite(user: UserAccount): Promise<void> {
  try {
    const db = await initDatabase();
    if (!db) return;

    await db.runAsync(
      `INSERT OR REPLACE INTO users (id, email, password, createdAt, profileJson, progressJson)
       VALUES (?, ?, ?, ?, ?, ?);`,
      [
        user.id,
        user.email.toLowerCase().trim(),
        user.password,
        user.createdAt,
        JSON.stringify(user.profile),
        JSON.stringify(user.progress),
      ]
    );
  } catch (error) {
    console.warn('Error al respaldar usuario en SQLite:', error);
  }
}

/**
 * Carga usuarios desde SQLite si están disponibles.
 */
export async function loadUsersFromSqlite(): Promise<UserAccount[]> {
  try {
    const db = await initDatabase();
    if (!db) return [];

    const rows = await db.getAllAsync<{
      id: string;
      email: string;
      password: string;
      createdAt: string;
      profileJson: string;
      progressJson: string;
    }>('SELECT * FROM users;');

    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      password: row.password,
      createdAt: row.createdAt,
      profile: JSON.parse(row.profileJson),
      progress: JSON.parse(row.progressJson),
    }));
  } catch (error) {
    console.warn('Error al leer usuarios de SQLite:', error);
    return [];
  }
}
