import { readBackup } from '@/db/backup-repository';
import { createPlant } from '@/db/plant-repository';
import { createRoom } from '@/db/room-repository';
import { createTestDatabase } from '@/db/test-database';
import { deleteAllPhotoFiles } from '@/features/photos/photo-storage';
import { clearSeries } from '@/features/series/series-store';

import { onCollectionReplaced } from './collection-replaced';
import { resetCollection } from './reset-collection';

jest.mock('@/features/photos/photo-storage', () => ({ deleteAllPhotoFiles: jest.fn() }));
jest.mock('@/features/series/series-store', () => ({ clearSeries: jest.fn() }));

it('vide la base, supprime les photos et prévient les écrans', () => {
  const { db, context } = createTestDatabase();
  const roomId = createRoom(db, context, 'Salon');
  const plant = { name: 'Monstera', roomId, intervalDays: 14, lastWateredDaysAgo: 2 };
  createPlant(db, context, { ...plant, photoPath: 'photos/a.jpg' }, '2027-01-01');
  const listener = jest.fn();
  const unsubscribe = onCollectionReplaced(listener);

  resetCollection(db, context);

  expect(readBackup(db, context)).toMatchObject({
    rooms: [],
    plants: [],
    tasks: [],
    events: [],
    customSpecies: [],
  });
  expect(deleteAllPhotoFiles).toHaveBeenCalledTimes(1);
  expect(clearSeries).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenCalledTimes(1);
  unsubscribe();
});
