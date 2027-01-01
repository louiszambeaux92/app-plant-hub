import { fireEvent, render, screen } from '@testing-library/react-native';

import { context, db } from '@/db/client';
import * as repository from '@/db/plant-repository';
import { deletePlant, listPlants } from '@/db/plant-repository';
import { createRoom, deleteRoom, listRooms } from '@/db/room-repository';
import { plants, rooms } from '@/db/schema';

import { SeriesScreen } from './SeriesScreen';
import type { Series } from './series-store';

jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
jest.mock('@/features/photos/pick-photo', () => ({ pickPhoto: jest.fn() }));
jest.mock('@/features/photos/photo-storage', () => ({ deletePhotoFile: jest.fn() }));
let mockSeries: Series | null = null;
let mockSaveFails = false;
jest.mock('./series-store', () => ({
  readSeries: () => mockSeries,
  saveSeries: (series: Series) => {
    if (mockSaveFails) throw new Error('disque plein');
    mockSeries = series;
  },
  clearSeries: () => {
    mockSeries = null;
  },
}));

const all = () => listPlants(db, { room: 'all', search: '' });

beforeEach(() => {
  mockSeries = null;
  db.delete(plants).run();
  db.delete(rooms).run();
});

/** Le nom latin désigne une seule espèce du catalogue. */
async function pickSpecies(latin: string) {
  await fireEvent.press(screen.getByLabelText(/^Espèce/));
  await fireEvent.changeText(screen.getByLabelText('Rechercher une espèce'), latin);
  await fireEvent.press(screen.getAllByText(latin)[0]);
}

async function addWithoutPhoto(name: string) {
  await fireEvent.press(screen.getByText('Sans photo'));
  await fireEvent.changeText(screen.getByLabelText('Nom'), name);
  await fireEvent.press(screen.getByText('Ajouter la plante'));
}

it('ajoute des plantes dans une pièce, fait le bilan puis permet de quitter', async () => {
  const onClose = jest.fn();
  await render(<SeriesScreen onClose={onClose} />);
  await fireEvent.press(screen.getByText('+ Salon'));
  await fireEvent.press(screen.getByText('Commencer'));
  await addWithoutPhoto('Kiki');
  // L'espèce pré-remplit le nom.
  await fireEvent.press(screen.getByText('Sans photo'));
  await pickSpecies('Epipremnum aureum');
  await fireEvent.press(screen.getByText('Ajouter la plante'));
  await fireEvent.press(screen.getByText('Pièce suivante'));

  expect(screen.getByText('2 plantes ajoutées dans Salon.')).toBeTruthy();
  const roomId = listRooms(db)[0].id;
  expect(all().map((plant) => [plant.name, plant.roomId])).toEqual([
    ['Kiki', roomId],
    ['Pothos', roomId],
  ]);
  expect(new Set(all().map((plant) => plant.nextDue)).size).toBe(2);
  expect(mockSeries).toBeNull();
  await fireEvent.press(screen.getByText('Terminer les ajouts'));
  expect(onClose).toHaveBeenCalled();
});

it('reprend un ajout interrompu', async () => {
  const first = await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Commencer'));
  await addWithoutPhoto('Kiki');
  await first.unmount();

  await render(<SeriesScreen onClose={jest.fn()} />);
  expect(screen.getByText('Déjà 1 plante ajoutée sans pièce.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Continuer cette pièce'));
  expect(screen.getByText('Sans pièce · plante 2')).toBeTruthy();
});

it('termine depuis la reprise, malgré une pièce et une plante supprimées entre-temps', async () => {
  const first = await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('+ Salon'));
  await fireEvent.press(screen.getByText('Commencer'));
  await addWithoutPhoto('Kiki');
  await addWithoutPhoto('Coco');
  await first.unmount();
  deleteRoom(db, context, listRooms(db)[0].id, null);
  deletePlant(db, all().find((plant) => plant.name === 'Coco')!.id);

  await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Pièce suivante'));
  expect(screen.getByText('1 plante ajoutée sans pièce.')).toBeTruthy();
});

it('permet de réessayer après un enregistrement ou une fin de pièce en échec', async () => {
  const fail = () => {
    throw new Error('disque plein');
  };
  await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Commencer'));

  jest.spyOn(repository, 'createPlant').mockImplementationOnce(fail);
  await addWithoutPhoto('Kiki');
  expect(screen.getByText('L’enregistrement a échoué. Réessayez.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Ajouter la plante'));
  expect(all()).toHaveLength(1);

  jest.spyOn(repository, 'spreadFirstDues').mockImplementationOnce(fail);
  await fireEvent.press(screen.getByText('Pièce suivante'));
  expect(screen.getByText('La pièce n’a pas pu être terminée. Réessayez.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Pièce suivante'));
  expect(screen.getByText('1 plante ajoutée sans pièce.')).toBeTruthy();
});

it('revient au nom après « Changer la photo », sans perdre la saisie', async () => {
  await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Commencer'));
  await fireEvent.press(screen.getByText('Sans photo'));
  await fireEvent.changeText(screen.getByLabelText('Nom'), 'Kiki');
  await fireEvent.press(screen.getByLabelText('Ajouter une photo'));
  expect(screen.queryByText('Terminer les ajouts')).toBeNull();
  await fireEvent.press(screen.getByText('Revenir au nom'));
  expect(screen.getByDisplayValue('Kiki')).toBeTruthy();
});

it('garde l’espèce choisie quand on complète le nom', async () => {
  const create = jest.spyOn(repository, 'createPlant');
  await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Commencer'));
  await fireEvent.press(screen.getByText('Sans photo'));
  await pickSpecies('Monstera deliciosa');
  await fireEvent.changeText(screen.getByLabelText('Nom'), 'Monstera du salon');
  await fireEvent.press(screen.getByText('Ajouter la plante'));
  expect(create.mock.calls.at(-1)?.[2]).toMatchObject({ speciesId: 'monstera-deliciosa' });
});

it('choisit le rythme à chaque plante, en reprenant le précédent', async () => {
  await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Commencer'));
  await fireEvent.press(screen.getByText('Sans photo'));
  await fireEvent.changeText(screen.getByLabelText('Nom'), 'Aloe');
  await fireEvent.press(screen.getByText('21 jours'));
  await fireEvent.press(screen.getByText('Ajouter la plante'));
  await addWithoutPhoto('Cactus');
  await addWithoutPhotoAndReminder('Kiki');

  expect(all().map((plant) => [plant.name, plant.intervalDays])).toEqual([
    ['Aloe', 21],
    ['Cactus', 21],
    ['Kiki', null],
  ]);
});

async function addWithoutPhotoAndReminder(name: string) {
  await fireEvent.press(screen.getByText('Sans photo'));
  await fireEvent.changeText(screen.getByLabelText('Nom'), name);
  await fireEvent.press(screen.getByText('Aucun rappel'));
  await fireEvent.press(screen.getByText('Ajouter la plante'));
}

it('désactive « Ajouter la plante » tant que le nom manque', async () => {
  await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Commencer'));
  await fireEvent.press(screen.getByText('Sans photo'));
  expect(screen.getByText('Nom (obligatoire)')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Ajouter la plante' })).toBeDisabled();
  await fireEvent.press(screen.getByText('Ajouter la plante'));
  expect(all()).toHaveLength(0);
  await fireEvent.changeText(screen.getByLabelText('Nom'), 'Kiki');
  expect(screen.getByRole('button', { name: 'Ajouter la plante' })).toBeEnabled();
});

it('garde la création de pièce discrète quand il y a déjà des pièces', async () => {
  createRoom(db, context, 'Salon');
  await render(<SeriesScreen onClose={jest.fn()} />);
  expect(screen.queryByLabelText('Nom de la nouvelle pièce')).toBeNull();
  await fireEvent.press(screen.getByText('+ Nouvelle pièce'));
  expect(screen.getByLabelText('Nom de la nouvelle pièce')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Créer' })).toBeDisabled();
});

it('quitte l’ajout depuis la saisie en étalant les rappels de la pièce', async () => {
  const onClose = jest.fn();
  await render(<SeriesScreen onClose={onClose} />);
  await fireEvent.press(screen.getByText('Commencer'));
  await addWithoutPhoto('Kiki');
  await addWithoutPhoto('Coco');
  await fireEvent.press(screen.getByText('Terminer les ajouts'));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(mockSeries).toBeNull();
  expect(new Set(all().map((plant) => plant.nextDue)).size).toBe(2);
});

it('propose de quitter après une pièce, mais pas avant', async () => {
  await render(<SeriesScreen onClose={jest.fn()} />);
  expect(screen.queryByText('Terminer les ajouts')).toBeNull();
  await fireEvent.press(screen.getByText('Commencer'));
  await addWithoutPhoto('Kiki');
  await fireEvent.press(screen.getByText('Pièce suivante'));
  expect(screen.getByText('Terminer les ajouts')).toBeTruthy();
});

it('ne propose pas de reprendre une pièce où rien n’a été ajouté', async () => {
  const first = await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Commencer'));
  await first.unmount();
  expect(mockSeries).toBeNull();
});

it('n’ajoute pas la plante en double si l’état de l’ajout ne s’écrit pas', async () => {
  await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Commencer'));
  mockSaveFails = true;
  await addWithoutPhoto('Kiki');
  expect(screen.queryByText('L’enregistrement a échoué. Réessayez.')).toBeNull();
  expect(all()).toHaveLength(1);
  mockSaveFails = false;
});

it('fait suivre le nom à l’espèce, sans écraser un nom saisi', async () => {
  await render(<SeriesScreen onClose={jest.fn()} />);
  await fireEvent.press(screen.getByText('Commencer'));
  await fireEvent.press(screen.getByText('Sans photo'));
  await pickSpecies('Epipremnum aureum');
  await pickSpecies('Monstera deliciosa');
  expect(screen.getByLabelText('Nom').props.value).toBe('Monstera');

  await fireEvent.changeText(screen.getByLabelText('Nom'), 'Kiki');
  await pickSpecies('Epipremnum aureum');
  expect(screen.getByLabelText('Nom').props.value).toBe('Kiki');
});
