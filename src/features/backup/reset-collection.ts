import { replaceCollection } from '@/db/backup-repository';
import type { Context, Database } from '@/db/types';
import { backupFormat, type BackupData } from '@/domain/backup';
import { deleteAllPhotoFiles } from '@/features/photos/photo-storage';
import { clearSeries } from '@/features/series/series-store';

import { notifyCollectionReplaced } from './collection-replaced';

/** Une collection vide : la remettre à la place de l'actuelle la réinitialise. */
function emptyCollection(context: Context): BackupData {
  return {
    format: backupFormat,
    exportedAt: context.now().toISOString(),
    rooms: [],
    customSpecies: [],
    plants: [],
    tasks: [],
    infestations: [],
    events: [],
  };
}

/** Supprime toutes les plantes, pièces et photos. Définitif : rien n'est sauvegardé avant. */
export function resetCollection(db: Database, context: Context): void {
  replaceCollection(db, emptyCollection(context));
  deleteAllPhotoFiles();
  // Comme après un import : l'ajout et la tournée en cours parlent de plantes disparues.
  clearSeries();
  notifyCollectionReplaced();
}
