import { asc } from 'drizzle-orm';

import { findSpeciesByName, type Species } from '../domain/catalog';
import { requireName } from '../domain/text';
import { customSpecies } from './schema';
import type { Context, Database } from './types';

/** Mes espèces, par nom. */
export function listCustomSpecies(db: Database): { id: string; name: string }[] {
  return db
    .select({ id: customSpecies.id, name: customSpecies.name })
    .from(customSpecies)
    .orderBy(asc(customSpecies.name))
    .all();
}

/**
 * Ajoute une espèce personnelle et renvoie son identifiant. Si le nom existe déjà dans le
 * catalogue ou dans mes espèces (accents et majuscules ignorés), c'est cette espèce qui est renvoyée.
 */
export function createCustomSpecies(
  db: Database,
  context: Context,
  catalog: readonly Species[],
  rawName: string,
): string {
  const name = requireName(rawName);
  return db.transaction((tx) => {
    const existing = findSpeciesByName(catalog, listCustomSpecies(tx), name);
    if (existing) return existing.id;
    const id = context.newId();
    tx.insert(customSpecies).values({ id, name, updatedAt: context.now().toISOString() }).run();
    return id;
  });
}
