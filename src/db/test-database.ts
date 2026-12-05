import BetterSqlite3 from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import * as schema from './schema';
import type { Context, Database } from './types';

/** Base en mémoire migrée et contexte déterministe, pour les tests uniquement. */
export function createTestDatabase(): { db: Database; context: Context } {
  const sqlite = new BetterSqlite3(':memory:');
  sqlite.pragma('foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: 'src/db/migrations' });

  let counter = 0;
  const context: Context = {
    newId: () => `id-${++counter}`,
    now: () => new Date('2027-01-01T10:00:00Z'),
  };
  return { db, context };
}
