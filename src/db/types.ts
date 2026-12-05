import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

/** Base synchrone : expo-sqlite sur le téléphone, better-sqlite3 dans les tests. */
export type Database = BaseSQLiteDatabase<'sync', unknown, typeof schema>;

/** Valeurs non déterministes, injectées pour pouvoir tester. */
export interface Context {
  newId: () => string;
  now: () => Date;
}
