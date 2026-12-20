import { File } from 'expo-file-system';

import { replaceCollection } from '@/db/backup-repository';
import type { Context, Database } from '@/db/types';
import { BackupError } from '@/domain/backup';
import { deletePhotoFile, photoPathFor, writePhoto } from '@/features/photos/photo-storage';
import { clearSeries } from '@/features/series/series-store';

import { maxArchiveSize, readArchive, tooLarge, type Archive } from './archive';
import { notifyCollectionReplaced } from './collection-replaced';

/** Fait choisir un fichier puis le contrôle, sans rien modifier. null : choix abandonné. */
export async function pickArchive(): Promise<Archive | null> {
  // Pas expo-document-picker : il copie le fichier dans un dossier qu'Expo Go ne laisse pas lire.
  // Ici le fichier est lu à sa place : ne jamais le supprimer, c'est celui de l'utilisateur.
  // Tous les types : Drive et les messageries n'annoncent pas toujours un zip comme tel.
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;
  if (picked.result.size > maxArchiveSize) throw new BackupError(tooLarge);
  return readArchive(await picked.result.bytes());
}

/**
 * Remplace la collection par celle de l'archive. Les photos sont d'abord écrites sous de nouveaux
 * noms : si quoi que ce soit échoue, les anciennes et la base restent intactes.
 */
export function importArchive(db: Database, context: Context, { data, photos }: Archive): void {
  const written: string[] = [];
  let oldPhotos: string[];
  try {
    const plants = data.plants.map((plant) => {
      const bytes = plant.photoPath ? photos.get(plant.photoPath) : undefined;
      if (!bytes) return { ...plant, photoPath: null };
      const id = context.newId();
      // Noté avant l'écriture : un fichier à moitié écrit est ainsi supprimé aussi.
      written.push(photoPathFor(id));
      const photoPath = writePhoto(bytes, id);
      return { ...plant, photoPath };
    });
    oldPhotos = replaceCollection(db, { ...data, plants });
  } catch (error) {
    written.forEach(deletePhotoFile);
    throw error;
  }
  oldPhotos.forEach(deletePhotoFile);
  // La série en cours parle de plantes et de pièces qui n'existent plus.
  clearSeries();
  notifyCollectionReplaced();
}
