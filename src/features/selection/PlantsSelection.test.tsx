import { act, fireEvent, render, screen } from '@testing-library/react-native';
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

  await fireEvent.press(screen.getByText('Arrosées avec engrais'));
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
