import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PlantsScreen from '@/app/(tabs)/plants';
import { context, db } from '@/db/client';
import { createPlant, getPlant } from '@/db/plant-repository';
import { createRoom } from '@/db/room-repository';
import { plants, rooms } from '@/db/schema';
import { toDay } from '@/domain/dates';
import { UndoProvider } from '@/features/undo/UndoProvider';

// Écran testé ici : tout fichier de src/app devient une route.
jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
jest.mock('@/features/series/use-series-in-progress', () => ({
  useSeriesInProgress: () => null,
}));
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn() },
  Link: ({ children }: { children: unknown }) => children,
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));

const today = toDay(new Date());
const add = (name: string, roomId: string | null = null) =>
  createPlant(db, context, { name, roomId, intervalDays: 14, lastWateredDaysAgo: null }, today);

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderScreen() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <UndoProvider>
        <PlantsScreen />
      </UndoProvider>
    </SafeAreaProvider>,
  );
  // Laisse passer la relecture différée de useDatabaseQuery.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  db.delete(plants).run();
  db.delete(rooms).run();
});

it('« Tout sélectionner » prend les plantes affichées et garde celles déjà cochées', async () => {
  const salon = createRoom(db, context, 'Salon');
  const monstera = add('Monstera', salon);
  const calathea = add('Calathea', salon);
  const pothos = add('Pothos');
  const ficus = add('Ficus');
  await renderScreen();

  await fireEvent(screen.getByLabelText(/^Ficus/), 'longPress');
  await fireEvent.press(screen.getByRole('button', { name: 'Salon' }));
  await fireEvent.press(screen.getByText('Tout sélectionner'));
  expect(screen.getByText('3 plantes')).toBeTruthy();

  await fireEvent.press(screen.getByLabelText('Noter un arrosage avec engrais'));
  for (const id of [monstera, calathea, ficus]) {
    expect(getPlant(db, id)).toMatchObject({ lastWateredOn: today, lastFertilizedOn: today });
  }
  expect(getPlant(db, pothos)?.lastWateredOn).toBeNull();
});

it('se ferme sans rien noter', async () => {
  const id = add('Monstera');
  await renderScreen();
  await fireEvent(screen.getByLabelText(/^Monstera/), 'longPress');
  await fireEvent.press(screen.getByText('Fermer'));
  expect(screen.getByText('Mes plantes')).toBeTruthy();
  expect(getPlant(db, id)?.lastWateredOn).toBeNull();
});

it('coche une autre plante par un appui ou un appui long, sans recréer les cartes', async () => {
  add('Monstera');
  add('Ficus');
  add('Pothos');
  // Une quatrième, pour que « 3 plantes » ne vienne que du titre de la sélection.
  add('Calathea');
  await renderScreen();
  const ficus = screen.getByLabelText(/^Ficus/);
  await fireEvent(screen.getByLabelText(/^Monstera/), 'longPress');
  expect(screen.getByLabelText(/^Ficus/)).toBe(ficus);
  await fireEvent.press(ficus);
  expect(screen.getByText('2 plantes')).toBeTruthy();
  // La carte garde son appui long : sans lui, relâcher décocherait la plante sur Android.
  await fireEvent(screen.getByLabelText(/^Pothos/), 'longPress');
  expect(screen.getByText('3 plantes')).toBeTruthy();
});

// Jest ne reproduit pas l'appui perdu sur Android : on vérifie le réglage qui l'évite.
it('ne détache pas les cartes hors écran', async () => {
  add('Monstera');
  await renderScreen();
  expect(screen.getByTestId('plant-list').props.removeClippedSubviews).toBe(false);
});

it('ouvre la fiche d’un appui hors sélection', async () => {
  const id = add('Monstera');
  await renderScreen();
  await fireEvent.press(screen.getByLabelText(/^Monstera/));
  expect(router.navigate).toHaveBeenCalledWith({ pathname: '/plants/[id]', params: { id } });
});
