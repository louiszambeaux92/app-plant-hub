import { strToU8, zipSync } from 'fflate';

import { readBackup } from '@/db/backup-repository';
import { createTestDatabase } from '@/db/test-database';
import { BackupError } from '@/domain/backup';

import { buildArchive, readArchive } from './archive';

const { db, context } = createTestDatabase();
const data = readBackup(db, context);

it('restitue les données et les photos', () => {
  const photos = new Map([['photos/a.jpg', new Uint8Array([1, 2, 3])]]);
  const archive = readArchive(buildArchive({ data, photos }));
  expect(archive.data).toEqual(data);
  expect(archive.photos.get('photos/a.jpg')).toEqual(new Uint8Array([1, 2, 3]));
});

it('ignore les fichiers inattendus de l’archive', () => {
  const bytes = zipSync({
    'data.json': strToU8(JSON.stringify(data)),
    'photos/../evil.jpg': new Uint8Array([1]),
    'autre.txt': new Uint8Array([1]),
  });
  expect(readArchive(bytes).photos.size).toBe(0);
});

it('refuse un fichier qui n’est pas un export', () => {
  expect(() => readArchive(strToU8('pas une archive'))).toThrow(BackupError);
  expect(() => readArchive(zipSync({ 'autre.txt': new Uint8Array([1]) }))).toThrow(BackupError);
});

it('refuse un contenu qui se décompresserait au-delà de la limite', () => {
  const bytes = buildArchive({ data, photos: new Map() });
  expect(() => readArchive(bytes, 10)).toThrow('trop volumineux');
});
