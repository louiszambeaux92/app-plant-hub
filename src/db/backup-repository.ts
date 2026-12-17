import { sql } from 'drizzle-orm';

import { backupFormat, type BackupData } from '../domain/backup';
import { customSpecies, events, infestations, plants, rooms, tasks } from './schema';
import type { Context, Database } from './types';

/** Toute la collection, pour l'export. */
export function readBackup(db: Database, context: Context): BackupData {
  return db.transaction((tx) => ({
    format: backupFormat,
    exportedAt: context.now().toISOString(),
    rooms: tx.select().from(rooms).all(),
    customSpecies: tx.select().from(customSpecies).all(),
    plants: tx.select().from(plants).all(),
    tasks: tx.select().from(tasks).all(),
    infestations: tx.select().from(infestations).all(),
    events: tx
      .select()
      .from(events)
      .orderBy(sql`rowid`)
      .all(),
  }));
}

/**
 * Remplace toute la collection par celle du fichier, en une transaction : tout ou rien.
 * Renvoie les chemins des anciennes photos, dont les fichiers restent à supprimer.
 */
export function replaceCollection(db: Database, data: BackupData): string[] {
  return db.transaction((tx) => {
    const oldPhotos = tx
      .select({ path: plants.photoPath })
      .from(plants)
      .all()
      .flatMap((plant) => (plant.path ? [plant.path] : []));

    // Des enfants vers les parents. « where 1 » : sans condition, SQLite peut vider une table sans
    // signaler les lignes, et les écrans ne se mettraient pas à jour.
    for (const table of [events, infestations, tasks, plants, rooms, customSpecies]) {
      tx.delete(table)
        .where(sql`1`)
        .run();
    }
    // Ligne par ligne : une insertion groupée dépasserait la limite de paramètres de SQLite.
    for (const row of data.rooms) tx.insert(rooms).values(row).run();
    for (const row of data.customSpecies) tx.insert(customSpecies).values(row).run();
    for (const row of data.plants) tx.insert(plants).values(row).run();
    for (const row of data.tasks) tx.insert(tasks).values(row).run();
    for (const row of data.infestations) tx.insert(infestations).values(row).run();
    for (const row of data.events) tx.insert(events).values(row).run();
    return oldPhotos;
  });
}
