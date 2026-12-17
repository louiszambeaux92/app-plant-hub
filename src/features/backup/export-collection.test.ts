import { shareAsync } from 'expo-sharing';

import { createPlant } from '@/db/plant-repository';
import { createTestDatabase } from '@/db/test-database';

import { readArchive } from './archive';
import { exportCollection } from './export-collection';
import { saveLastExport } from './last-export';

let mockWritten: Uint8Array;
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  Directory: jest.fn(() => ({ exists: false, create: jest.fn(), delete: jest.fn() })),
  File: jest.fn(() => ({
    uri: 'file:///cache/export/canopals.zip',
    write: (bytes: Uint8Array) => {
      mockWritten = bytes;
    },
  })),
}));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('./last-export', () => ({ saveLastExport: jest.fn() }));
jest.mock('@/features/photos/photo-storage', () => ({
  readPhoto: async (path: string) => (path === 'photos/presente.jpg' ? new Uint8Array([7]) : null),
}));

it('met les plantes et les photos présentes dans le fichier partagé', async () => {
  const { db, context } = createTestDatabase();
  const plant = { roomId: null, intervalDays: 14, lastWateredDaysAgo: null };
  for (const name of ['presente', 'disparue']) {
    createPlant(db, context, { ...plant, name, photoPath: `photos/${name}.jpg` }, '2027-01-01');
  }

  await exportCollection(db, context);

  const archive = readArchive(mockWritten);
  expect(archive.data.plants.map((row) => row.name)).toEqual(['presente', 'disparue']);
  expect([...archive.photos.keys()]).toEqual(['photos/presente.jpg']);
  expect(shareAsync).toHaveBeenCalledWith('file:///cache/export/canopals.zip', expect.anything());
  expect(saveLastExport).toHaveBeenCalled();
});
