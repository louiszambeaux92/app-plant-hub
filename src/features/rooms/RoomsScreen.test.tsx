import { fireEvent, render, screen } from '@testing-library/react-native';

import RoomsScreen from '@/app/rooms';
import { context, db } from '@/db/client';
import { createRoom, listRooms } from '@/db/room-repository';
import { rooms } from '@/db/schema';

// Écran testé ici : tout fichier de src/app devient une route.
jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
  router: { canGoBack: () => true, back: jest.fn(), replace: jest.fn() },
}));

const roomNames = () => listRooms(db).map((room) => room.name);

beforeEach(() => {
  db.delete(rooms).run();
});
afterEach(() => jest.useRealTimers());

it('ne crée qu’une pièce malgré un double appui sur une suggestion', async () => {
  // Relecture différée bloquée : l'écran garde sa liste d'avant, comme entre deux appuis rapides.
  jest.useFakeTimers();
  await render(<RoomsScreen />);
  await fireEvent.press(screen.getByText('+ Salon'));
  await fireEvent.press(screen.getByText('+ Salon'));
  expect(roomNames()).toEqual(['Salon']);
  expect(screen.getByText('La pièce « Salon » existe déjà.')).toBeTruthy();
});

it('refuse d’ajouter une pièce qui existe déjà, accents et majuscules ignorés', async () => {
  createRoom(db, context, 'Véranda');
  await render(<RoomsScreen />);
  await fireEvent.changeText(screen.getByLabelText('Nom de la nouvelle pièce'), 'veranda');
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(roomNames()).toEqual(['Véranda']);
  expect(screen.getByText('La pièce « veranda » existe déjà.')).toBeTruthy();
});

it('refuse de renommer une pièce avec le nom d’une autre', async () => {
  createRoom(db, context, 'Salon');
  createRoom(db, context, 'Bureau');
  await render(<RoomsScreen />);
  await fireEvent.press(screen.getByLabelText('Renommer Bureau'));
  await fireEvent.changeText(screen.getByLabelText('Nom de la pièce'), 'salon');
  await fireEvent.press(screen.getByText('Enregistrer'));
  expect(screen.getByText('La pièce « salon » existe déjà.')).toBeTruthy();
  expect(roomNames()).toEqual(['Salon', 'Bureau']);
});

it('accepte un simple changement de casse au renommage', async () => {
  createRoom(db, context, 'salon');
  await render(<RoomsScreen />);
  await fireEvent.press(screen.getByLabelText('Renommer salon'));
  await fireEvent.changeText(screen.getByLabelText('Nom de la pièce'), 'Salon');
  await fireEvent.press(screen.getByText('Enregistrer'));
  expect(roomNames()).toEqual(['Salon']);
});
