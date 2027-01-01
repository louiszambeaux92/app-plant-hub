import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CheckScreen from '@/app/plants/[id]/check';
import { listHistory } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { setFertilizer } from '@/db/fertilizer-repository';
import { openInfestation } from '@/db/infestation-repository';
import { createPlant, getPlant } from '@/db/plant-repository';
import { createRoom } from '@/db/room-repository';
import { plants, rooms } from '@/db/schema';
import { toDay, addDays } from '@/domain/dates';
import { UNDO_DELAY_MS, UndoProvider } from '@/features/undo/UndoProvider';

// Écran testé ici : tout fichier de src/app devient une route.
jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
// La base de test ne signale pas ses changements : notify() le fait à sa place.
const mockListeners = new Set<(event: { tableName: string }) => void>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: { tableName: string }) => void) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));
let mockId = '';
jest.mock('expo-router', () => ({
  router: { canGoBack: () => true, back: jest.fn(), replace: jest.fn(), navigate: jest.fn() },
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
  useLocalSearchParams: () => ({ id: mockId }),
}));

const today = toDay(new Date());

beforeEach(() => {
  db.delete(plants).run();
  db.delete(rooms).run();
  jest.mocked(router.back).mockClear();
  const roomId = createRoom(db, context, 'Salon');
  mockId = createPlant(
    db,
    context,
    { name: 'Monstera', roomId, intervalDays: 14, lastWateredDaysAgo: null },
    today,
  );
});
afterEach(() => jest.useRealTimers());

// Fourni par Expo Router dans l'application.
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const renderScreen = () =>
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <UndoProvider>
        <CheckScreen />
      </UndoProvider>
    </SafeAreaProvider>,
  );

it('affiche la pièce et le rythme', async () => {
  await renderScreen();
  expect(screen.getByText('Monstera')).toBeTruthy();
  expect(screen.getByText('Salon · vérifier tous les 14 jours')).toBeTruthy();
});

it('note l’arrosage, ferme l’écran et propose d’annuler', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByText('Noter un arrosage'));
  expect(getPlant(db, mockId)?.nextDue).toBe(addDays(today, 14));
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Monstera arrosée')).toBeTruthy();

  await fireEvent.press(screen.getByText('Annuler'));
  expect(getPlant(db, mockId)?.nextDue).toBe(today);
  expect(listHistory(db, mockId)).toHaveLength(0);
  expect(screen.queryByText('Monstera arrosée')).toBeNull();
});

it('replanifie selon le délai choisi après « Vérifiée, pas arrosée »', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByText('3 jours'));
  expect(getPlant(db, mockId)?.nextDue).toBe(addDays(today, 3));
  expect(getPlant(db, mockId)?.lastCheckedOn).toBe(today);
  expect(screen.getByText('Monstera vérifiée, à revoir dans 3 jours')).toBeTruthy();
});

it('reporte à demain sans compter de vérification', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByText('Pas le temps, reporter'));
  expect(getPlant(db, mockId)?.nextDue).toBe(addDays(today, 1));
  expect(getPlant(db, mockId)?.lastCheckedOn).toBeNull();
});

it('ne note qu’une action malgré un double appui', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByText('Noter un arrosage'));
  await fireEvent.press(screen.getByText('Noter un arrosage'));
  expect(listHistory(db, mockId)).toHaveLength(1);
});

it('retire le bandeau après quelques secondes', async () => {
  jest.useFakeTimers();
  await renderScreen();
  await fireEvent.press(screen.getByText('Noter un arrosage'));
  expect(screen.getByText('Monstera arrosée')).toBeTruthy();
  await act(() => jest.advanceTimersByTime(UNDO_DELAY_MS));
  expect(screen.queryByText('Monstera arrosée')).toBeNull();
});

it('affiche « Plante introuvable » pour un identifiant inconnu', async () => {
  mockId = 'inconnue';
  await renderScreen();
  expect(screen.getByText('Plante introuvable')).toBeTruthy();
});

it('ouvre la modification de la plante', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByLabelText('Modifier'));
  expect(router.navigate).toHaveBeenCalledWith({
    pathname: '/plants/[id]/edit',
    params: { id: mockId },
  });
});

it('garde l’écran ouvert tant que l’arrosage ou le soin reste à noter', async () => {
  openInfestation(db, context, mockId, { pest: 'thrips', intervalDays: 7 }, today);
  await renderScreen();
  await fireEvent.press(screen.getByText('Noter un arrosage'));
  expect(router.back).not.toHaveBeenCalled();
  expect(screen.queryByText('Noter un arrosage')).toBeNull();

  await fireEvent.press(screen.getByText('Noter un traitement'));
  expect(getPlant(db, mockId)).toMatchObject({ lastWateredOn: today, lastTreatedOn: today });
  expect(router.back).toHaveBeenCalledTimes(1);
});

it('« Plus tard » reporte le soin sans toucher à l’arrosage', async () => {
  openInfestation(db, context, mockId, { pest: 'thrips', intervalDays: 7 }, today);
  await renderScreen();
  await fireEvent.press(screen.getByText('Plus tard'));
  expect(getPlant(db, mockId)).toMatchObject({
    nextDue: today,
    treatmentNextDue: addDays(today, 1),
  });
  expect(screen.queryByText('Plus tard')).toBeNull();
  expect(router.back).not.toHaveBeenCalled();
});

it('signale un nuisible sans quitter l’écran, et propose alors le soin', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByText('Signaler un nuisible'));
  await fireEvent.press(screen.getByText('Thrips'));
  await fireEvent.press(screen.getByRole('button', { name: 'Signaler' }));
  await act(async () => {
    mockListeners.forEach((listener) => listener({ tableName: 'infestations' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  expect(getPlant(db, mockId)).toMatchObject({ pest: 'thrips', treatmentNextDue: today });
  expect(screen.getByText('Noter un traitement')).toBeTruthy();
  expect(screen.queryByText('Signaler un nuisible')).toBeNull();
  expect(router.back).not.toHaveBeenCalled();
});

it('note l’arrosage avec engrais quand il est prévu', async () => {
  setFertilizer(db, context, mockId, { intervalDays: 30, lastFedDaysAgo: null }, today);
  await renderScreen();
  await fireEvent.press(screen.getByLabelText('Noter un arrosage avec engrais'));
  expect(getPlant(db, mockId)).toMatchObject({ lastWateredOn: today, lastFertilizedOn: today });
  expect(screen.getByText('Monstera arrosée avec engrais')).toBeTruthy();
  expect(router.back).toHaveBeenCalledTimes(1);
});

it('revient à « Aujourd’hui » sans rien noter', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByLabelText('Aujourd’hui'));
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(listHistory(db, mockId)).toHaveLength(0);
});
