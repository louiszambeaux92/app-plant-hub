import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import TodayScreen from '@/app/(tabs)/index';
import { listHistory, recordAction } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { createPlant, getPlant, type NewPlant } from '@/db/plant-repository';
import { createRoom } from '@/db/room-repository';
import { plants, rooms } from '@/db/schema';
import { addDays, toDay } from '@/domain/dates';
import { UndoProvider } from '@/features/undo/UndoProvider';

// Écran testé ici : tout fichier de src/app devient une route.
jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
let mockParams: { tournee?: string } = {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), setParams: jest.fn() },
  useLocalSearchParams: () => mockParams,
  Link: ({ children }: { children: unknown }) => children,
  // L'onglet est toujours affiché pendant le test.
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));

const today = toDay(new Date());
const add = (plant: Partial<NewPlant> & { name: string }, day = today) =>
  createPlant(
    db,
    context,
    { roomId: null, intervalDays: 14, lastWateredDaysAgo: null, ...plant },
    day,
  );

// Fourni par Expo Router dans l'application.
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderScreen() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <UndoProvider>
        <TodayScreen />
      </UndoProvider>
    </SafeAreaProvider>,
  );
  // Laisse passer la relecture différée de useDatabaseQuery.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  db.delete(plants).run();
  db.delete(rooms).run();
  jest.mocked(router.push).mockClear();
  jest.mocked(router.setParams).mockClear();
  mockParams = {};
});

it('invite à ajouter des plantes quand il n’y en a aucune', async () => {
  await renderScreen();
  expect(screen.getByText('Ajouter une plante')).toBeTruthy();
});

it('propose d’ajouter une plante depuis l’accueil, avec ou sans plante à voir', async () => {
  add({ name: 'Ficus', intervalDays: 3, lastWateredDaysAgo: 0 });
  await renderScreen();
  expect(screen.getByText('+ Ajouter')).toBeTruthy();
  add({ name: 'Monstera', intervalDays: 3, lastWateredDaysAgo: 5 });
  await renderScreen();
  expect(screen.getAllByText('+ Ajouter').length).toBeGreaterThan(0);
});

it('annonce le prochain rappel quand tout est à jour', async () => {
  add({ name: 'Ficus', intervalDays: 3, lastWateredDaysAgo: 0 });
  add({ name: 'Cactus', intervalDays: null });
  await renderScreen();
  expect(screen.getByText('Tout le monde est à jour.')).toBeTruthy();
  expect(screen.getByText('Prochain rappel dans 3 jours')).toBeTruthy();
});

it('groupe les plantes à voir par pièce, la plus en retard en tête', async () => {
  const salon = createRoom(db, context, 'Salon');
  const chambre = createRoom(db, context, 'Chambre');
  add({ name: 'Pothos' });
  add({ name: 'Hoya', roomId: chambre });
  add({ name: 'Monstera', roomId: salon });
  add({ name: 'Calathea', roomId: salon }, addDays(today, -3));
  const ficus = add({ name: 'Ficus', roomId: salon });
  recordAction(db, context, getPlant(db, ficus)?.wateringTaskId ?? '', { type: 'watered' }, today);

  await renderScreen();
  expect(screen.getByText('4 d’entre elles vous attendent')).toBeTruthy();
  expect(screen.getByText('👁 À voir 4')).toBeTruthy();
  expect(screen.getAllByRole('header').map((header) => header.props.children)).toEqual([
    'Aujourd’hui',
    'Salon',
    'Chambre',
    'Sans pièce',
  ]);
  const cards = screen.getAllByRole('button').filter((button) => button.props.accessibilityHint);
  expect(cards.map((card) => card.props.accessibilityLabel)).toEqual([
    'Calathea, À voir depuis 3 jours',
    'Monstera, À voir aujourd’hui',
    'Hoya, À voir aujourd’hui',
    'Pothos, À voir aujourd’hui',
  ]);
  expect(screen.queryByText('Ficus')).toBeNull();
});

it('ouvre la vérification d’un appui sur une carte', async () => {
  const id = add({ name: 'Monstera' });
  await renderScreen();
  await fireEvent.press(screen.getByLabelText('Monstera, À voir aujourd’hui'));
  expect(router.push).toHaveBeenCalledWith({ pathname: '/plants/[id]/check', params: { id } });
});

describe('tournée', () => {
  let ids: Record<string, string>;

  beforeEach(() => {
    const salon = createRoom(db, context, 'Salon');
    ids = {
      monstera: add({ name: 'Monstera', roomId: salon }),
      calathea: add({ name: 'Calathea', roomId: salon, intervalDays: 7 }),
      pothos: add({ name: 'Pothos' }),
    };
  });

  const due = (name: string) => getPlant(db, ids[name])?.nextDue;
  const history = (name: string) => listHistory(db, ids[name]).map((event) => event.type);
  const card = (name: string) => screen.getByLabelText(new RegExp(`^${name}, `));
  // La pastille est à côté de la zone pressable de la carte, dans le même bloc.
  const skip = (name: string) => within(card(name).parent!).getByText('Pas besoin');
  const startRound = () => fireEvent.press(screen.getByText('Faire la tournée'));

  it('note l’arrosage d’un appui et l’annule d’un second', async () => {
    await renderScreen();
    await startRound();
    await fireEvent.press(card('Monstera'));
    expect(due('monstera')).toBe(addDays(today, 14));
    expect(screen.getByLabelText('Monstera, ✓ Arrosée')).toBeTruthy();
    expect(screen.getByText('Tournée : 1 arrosée, 2 pas vues')).toBeTruthy();

    await fireEvent.press(card('Monstera'));
    expect(due('monstera')).toBe(today);
    expect(history('monstera')).toEqual([]);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('« Pas besoin » note une vérification, et l’arrosage la remplace', async () => {
    await renderScreen();
    await startRound();
    await fireEvent.press(skip('Pothos'));
    expect(due('pothos')).toBe(addDays(today, 3));
    expect(screen.getByLabelText('Pothos, ✓ Vérifiée, revoir dans 3 j')).toBeTruthy();

    await fireEvent.press(card('Pothos'));
    expect(due('pothos')).toBe(addDays(today, 14));
    expect(history('pothos')).toEqual(['watered']);
  });

  it('arrose d’un coup les plantes pas encore notées d’une pièce', async () => {
    await renderScreen();
    await startRound();
    await fireEvent.press(skip('Calathea'));
    await fireEvent.press(screen.getByLabelText('Noter arrosées toutes les plantes de Salon'));
    expect(history('monstera')).toEqual(['watered']);
    expect(history('calathea')).toEqual(['checked']);
    expect(due('pothos')).toBe(today);
  });

  it('termine en reportant à demain les plantes pas vues', async () => {
    await renderScreen();
    await startRound();
    await fireEvent.press(card('Monstera'));
    await fireEvent.press(screen.getByText('Terminer'));
    expect(screen.getByText('Bilan : 1 arrosée, 2 pas vues')).toBeTruthy();

    await fireEvent.press(screen.getByText('Reporter à demain'));
    expect(due('calathea')).toBe(addDays(today, 1));
    expect(due('pothos')).toBe(addDays(today, 1));
    expect(due('monstera')).toBe(addDays(today, 14));
    expect(screen.getByText('2 plantes reportées à demain')).toBeTruthy();
    expect(screen.queryByText('Terminer')).toBeNull();
  });

  it('termine en laissant les plantes pas vues à voir', async () => {
    await renderScreen();
    await startRound();
    await fireEvent.press(screen.getByText('Terminer'));
    await fireEvent.press(screen.getByText('Les laisser à voir'));
    expect(due('pothos')).toBe(today);
    expect(screen.getByText('Faire la tournée')).toBeTruthy();
  });

  it('commence aussi par un appui long', async () => {
    await renderScreen();
    await fireEvent(card('Pothos'), 'longPress');
    expect(screen.getByText('Tournée : 3 pas vues')).toBeTruthy();
  });
});

it('démarre la tournée quand on arrive par la notification', async () => {
  add({ name: 'Ficus', intervalDays: 3, lastWateredDaysAgo: 5 });
  mockParams = { tournee: '1' };
  await renderScreen();
  expect(screen.getByText('Terminer')).toBeTruthy();
  expect(router.setParams).toHaveBeenCalledWith({ tournee: undefined });
});

it('n’ouvre pas de tournée quand plus aucune plante n’est à voir', async () => {
  add({ name: 'Ficus', intervalDays: 3, lastWateredDaysAgo: 0 });
  mockParams = { tournee: '1' };
  await renderScreen();
  expect(screen.getByText('Tout le monde est à jour.')).toBeTruthy();
  expect(screen.queryByText('Terminer')).toBeNull();
});
