import { drizzle } from 'drizzle-orm/expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';
import type { Context } from './types';

const sqlite = openDatabaseSync('canopals.db', { enableChangeListener: true });
sqlite.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });

export const context: Context = { newId: randomUUID, now: () => new Date() };
