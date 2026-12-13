import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import TodayScreen from '@/app/(tabs)/index';
import { recordAction } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { createPlant, getPlant, type NewPlant } from '@/db/plant-repository';
import { createRoom } from '@/db/room-repository';
import { plants, rooms } from '@/db/schema';
import { addDays, toDay } from '@/domain/dates';

// Écran testé ici : tout fichier de src/app devient une route.
jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  Link: ({ children }: { children: unknown }) => children,
}));

const today = toDay(new Date());
const add = (plant: Partial<NewPlant> & { name: string }, day = today) =>
  createPlant(db, context, { roomId: null, intervalDays: 14, firstCheck: 'due', ...plant }, day);

async function renderScreen() {
  await render(<TodayScreen />);
  // Laisse passer la relecture différée de useDatabaseQuery.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  db.delete(plants).run();
  db.delete(rooms).run();
  jest.mocked(router.push).mockClear();
});

it('invite à ajouter des plantes quand il n’y en a aucune', async () => {
  await renderScreen();
  expect(screen.getByText('Ajouter une plante')).toBeTruthy();
});

it('annonce le prochain rappel quand tout est à jour', async () => {
  add({ name: 'Ficus', intervalDays: 3, firstCheck: 'seen' });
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
  expect(screen.getByText('💧 Arrosage 4')).toBeTruthy();
  expect(screen.getAllByRole('header').map((header) => header.props.children)).toEqual([
    'Aujourd’hui',
    'Salon',
    'Chambre',
    'Sans pièce',
  ]);
  expect(screen.getAllByRole('button').map((card) => card.props.accessibilityLabel)).toEqual([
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
