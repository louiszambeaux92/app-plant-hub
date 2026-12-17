import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';

import {
  BackupError,
  damaged,
  parseBackup,
  photoPathPattern,
  type BackupData,
} from '@/domain/backup';

const dataFile = 'data.json';

/** Au-delà, l'application risquerait d'être fermée faute de mémoire : des centaines de photos. */
export const maxArchiveSize = 300 * 1024 * 1024;
export const tooLarge = 'Ce fichier est trop volumineux pour être un export Canopals.';

export interface Archive {
  data: BackupData;
  /** Contenu des photos, par chemin relatif. */
  photos: Map<string, Uint8Array>;
}

/** Zip contenant data.json et photos/. */
export function buildArchive({ data, photos }: Archive): Uint8Array {
  const files: Zippable = { [dataFile]: strToU8(JSON.stringify(data)) };
  // Niveau 0 : un JPEG ne se compresse plus.
  for (const [path, bytes] of photos) files[path] = [bytes, { level: 0 }];
  return zipSync(files);
}

/** Ouvre et contrôle un export. Lève BackupError avec un message affichable. */
export function readArchive(bytes: Uint8Array, maxSize: number = maxArchiveSize): Archive {
  let unpacked = 0;
  let files: Record<string, Uint8Array>;
  try {
    // Tout autre fichier de l'archive est ignoré, donc jamais écrit sur le téléphone.
    files = unzipSync(bytes, {
      filter: (file) => {
        if (file.name !== dataFile && !photoPathPattern.test(file.name)) return false;
        // Taille annoncée, contrôlée avant que la mémoire soit réservée.
        unpacked += file.originalSize;
        if (unpacked > maxSize) throw new BackupError(tooLarge);
        return true;
      },
    });
  } catch (error) {
    if (error instanceof BackupError) throw error;
    throw new BackupError(damaged);
  }
  const { [dataFile]: json, ...photos } = files;
  if (!json) throw new BackupError(damaged);
  return { data: parseBackup(strFromU8(json)), photos: new Map(Object.entries(photos)) };
}
