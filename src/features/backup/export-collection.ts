import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { readBackup } from '@/db/backup-repository';
import type { Context, Database } from '@/db/types';
import { toDay } from '@/domain/dates';
import { readPhoto } from '@/features/photos/photo-storage';

import { buildArchive } from './archive';
import { saveLastExport } from './last-export';

/** Crée le fichier d'export et ouvre le partage d'Android. */
export async function exportCollection(db: Database, context: Context): Promise<void> {
  const data = readBackup(db, context);
  const photos = new Map<string, Uint8Array>();
  for (const { photoPath } of data.plants) {
    if (!photoPath) continue;
    const bytes = await readPhoto(photoPath);
    if (bytes) photos.set(photoPath, bytes);
  }

  // Le fichier précédent est effacé ici et non après le partage : l'application qui le reçoit peut
  // encore le lire quand le partage se referme.
  const directory = new Directory(Paths.cache, 'export');
  if (directory.exists) directory.delete();
  directory.create();
  const file = new File(directory, `canopals-${toDay(context.now())}.zip`);
  file.write(buildArchive({ data, photos }));

  await shareAsync(file.uri, { mimeType: 'application/zip', dialogTitle: 'Exporter mes plantes' });
  // Android ne dit pas si le fichier a été envoyé ou le partage abandonné.
  saveLastExport(toDay(context.now()));
}
