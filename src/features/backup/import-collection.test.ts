import { File } from 'expo-file-system';

import { readBackup } from '@/db/backup-repository';
import { createPlant } from '@/db/plant-repository';
import { createCustomSpecies } from '@/db/species-repository';
import { createTestDatabase } from '@/db/test-database';
import { deletePhotoFile, writePhoto } from '@/features/photos/photo-storage';
import { clearSeries } from '@/features/series/series-store';

import { buildArchive } from './archive';
import { onCollectionReplaced } from './collection-replaced';
import { importArchive, pickArchive } from './import-collection';

jest.mock('expo-file-system', () => ({ File: { pickFileAsync: jest.fn() } }));
jest.mock('@/features/photos/photo-storage', () => ({
  photoPathFor: (id: string) => `photos/new-${id}.jpg`,
  writePhoto: jest.fn((_bytes: Uint8Array, id: string) => `photos/new-${id}.jpg`),
  deletePhotoFile: jest.fn(),
}));

jest.mock('@/features/series/series-store', () => ({ clearSeries: jest.fn() }));

const deleted = () => jest.mocked(deletePhotoFile).mock.calls.map(([path]) => path);

function setup() {
  const { db, context } = createTestDatabase();
  const plant = { name: 'Monstera', roomId: null, intervalDays: 14, lastWateredDaysAgo: null };
  createPlant(db, context, { ...plant, photoPath: 'photos/a.jpg' }, '2027-01-01');
  const data = readBackup(db, context);
  const photos = new Map([['photos/a.jpg', new Uint8Array([1])]]);
  return { db, context, data, photos };
}

beforeEach(() => jest.clearAllMocks());

it('écrit les photos sous un nouveau nom puis supprime les anciennes', () => {
  const { db, context, data, photos } = setup();
  importArchive(db, context, { data, photos });

  expect(writePhoto).toHaveBeenCalledTimes(1);
  expect(readBackup(db, context).plants[0].photoPath).toMatch(/^photos\/new-/);
  expect(deleted()).toEqual(['photos/a.jpg']);
});

it('laisse la plante sans photo si le fichier ne la contient pas', () => {
  const { db, context, data } = setup();
  importArchive(db, context, { data, photos: new Map() });
  expect(readBackup(db, context).plants[0].photoPath).toBeNull();
});

it('en cas d’échec, supprime les nouvelles photos et garde les anciennes', () => {
  const { db, context, data, photos } = setup();
  const broken = { ...data, tasks: [{ ...data.tasks[0], plantId: 'absente' }] };

  expect(() => importArchive(db, context, { data: broken, photos })).toThrow();
  expect(readBackup(db, context).plants[0].photoPath).toBe('photos/a.jpg');
  expect(deleted()).toHaveLength(1);
  expect(deleted()[0]).toMatch(/^photos\/new-/);
});

it('prévient les écrans après un import réussi seulement', () => {
  const { db, context, data, photos } = setup();
  const listener = jest.fn();
  const unsubscribe = onCollectionReplaced(listener);
  const broken = { ...data, tasks: [{ ...data.tasks[0], plantId: 'absente' }] };

  expect(() => importArchive(db, context, { data: broken, photos })).toThrow();
  expect(listener).not.toHaveBeenCalled();
  expect(clearSeries).not.toHaveBeenCalled();
  importArchive(db, context, { data, photos });
  expect(clearSeries).toHaveBeenCalledTimes(1);
  expect(listener).toHaveBeenCalledTimes(1);
  unsubscribe();
});

const picked = (size: number, bytes: () => Promise<Uint8Array>) =>
  jest.mocked(File.pickFileAsync as () => Promise<unknown>).mockResolvedValue({
    canceled: false,
    result: { size, bytes },
  });

it('lit le fichier choisi à sa place', async () => {
  const { data, photos } = setup();
  picked(100, async () => buildArchive({ data, photos }));
  await expect(pickArchive()).resolves.toMatchObject({ data });
});

it('refuse un fichier trop volumineux sans le charger', async () => {
  const bytes = jest.fn();
  picked(400 * 1024 * 1024, bytes);
  await expect(pickArchive()).rejects.toThrow('trop volumineux');
  expect(bytes).not.toHaveBeenCalled();
});

it('garde les espèces personnelles et l’espèce des plantes', () => {
  const { db, context } = createTestDatabase();
  const hoya = createCustomSpecies(db, context, [], 'Hoya linearis');
  const plant = { name: 'Kiki', roomId: null, intervalDays: 14, lastWateredDaysAgo: null };
  createPlant(db, context, { ...plant, speciesId: hoya }, '2027-01-01');
  const data = readBackup(db, context);

  const other = createTestDatabase();
  importArchive(other.db, other.context, { data, photos: new Map() });

  const restored = readBackup(other.db, other.context);
  expect(restored.customSpecies.map((species) => species.name)).toEqual(['Hoya linearis']);
  expect(restored.plants[0].speciesId).toBe(hoya);
});
