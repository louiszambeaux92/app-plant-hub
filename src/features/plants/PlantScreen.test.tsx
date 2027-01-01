import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PlantScreen from '@/app/plants/[id]';
import { listHistory, recordAction } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { createPlant, getPlant } from '@/db/plant-repository';
import { plants } from '@/db/schema';
import { addDays, toDay } from '@/domain/dates';
import { UndoProvider } from '@/features/undo/UndoProvider';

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
  router: { canGoBack: () => false, back: jest.fn(), replace: jest.fn(), navigate: jest.fn() },
  useLocalSearchParams: () => ({ id: mockId }),
  Link: ({ children }: { children: unknown }) => children,
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));

const today = toDay(new Date());

// Fourni par Expo Router dans l'application.
const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

/** Signale un changement de la base et laisse passer la relecture différée. */
async function notify() {
  await act(async () => {
    for (const tableName of ['events', 'infestations']) {
      mockListeners.forEach((listener) => listener({ tableName }));
    }
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function renderScreen() {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <UndoProvider>
        <PlantScreen />
      </UndoProvider>
    </SafeAreaProvider>,
  );
  await notify();
}

beforeEach(() => {
  db.delete(plants).run();
  jest.restoreAllMocks();
  mockId = createPlant(
    db,
    context,
    { name: 'Monstera', roomId: null, intervalDays: 14, lastWateredDaysAgo: null },
    addDays(today, -20),
  );
});

it('signale un nuisible, note un traitement, clôture et garde tout dans l’historique', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  await renderScreen();
  await fireEvent.press(screen.getByText('Signaler un nuisible'));
  expect(screen.getByRole('button', { name: 'Signaler' })).toBeDisabled();
  await fireEvent.press(screen.getByText('Thrips'));
  await fireEvent.press(screen.getByRole('button', { name: 'Signaler' }));
  await notify();
  expect(getPlant(db, mockId)).toMatchObject({ pest: 'thrips', treatmentNextDue: today });
  // Une seule infestation à la fois : le bouton disparaît tant qu'elle est ouverte.
  expect(screen.queryByText('Signaler un nuisible')).toBeNull();

  await fireEvent.press(screen.getByText('Noter un traitement'));
  await notify();
  expect(screen.getByText('✓ Traitement noté aujourd’hui')).toBeTruthy();
  expect(screen.getByText('Traitement fait : thrips')).toBeTruthy();

  await fireEvent.press(screen.getByText('C’est réglé'));
  expect(alert.mock.calls[0][0]).toBe('Plus de thrips sur Monstera ?');
  await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());
  await notify();

  expect(getPlant(db, mockId)?.pest).toBeNull();
  expect(screen.getByText('Signaler un nuisible')).toBeTruthy();
  expect(screen.getByText('Nuisible signalé : thrips')).toBeTruthy();
  expect(screen.getByText('Infestation réglée : thrips')).toBeTruthy();
  expect(screen.queryByLabelText(/^Annuler : Traitement fait/)).toBeNull();
});

it('affiche « Plante introuvable » pour un identifiant inconnu (lien profond)', async () => {
  mockId = 'inconnue';
  await renderScreen();
  expect(screen.getByText('Plante introuvable')).toBeTruthy();
  expect(screen.getByText('Cette plante a été supprimée.')).toBeTruthy();
});

it('arrose la plante hors rappel, une seule fois par jour', async () => {
  await renderScreen();
  expect(screen.getByText('Aucune action notée pour l’instant.')).toBeTruthy();

  await fireEvent.press(screen.getByText('Noter un arrosage'));
  await fireEvent.press(screen.getByText('Noter un arrosage'));
  expect(listHistory(db, mockId)).toHaveLength(1);
  expect(getPlant(db, mockId)?.nextDue).toBe(addDays(today, 14));
  expect(screen.getByText('Monstera arrosée')).toBeTruthy();

  await notify();
  expect(screen.getByText('✓ Arrosage noté aujourd’hui')).toBeTruthy();
  expect(screen.getByText('Arrosée')).toBeTruthy();
});

it('liste l’historique et n’annule que la dernière action, après confirmation', async () => {
  const taskId = getPlant(db, mockId)?.wateringTaskId ?? '';
  recordAction(db, context, taskId, { type: 'watered' }, addDays(today, -10));
  recordAction(db, context, taskId, { type: 'checked', delayDays: 3 }, addDays(today, -1));
  const alert = jest.spyOn(Alert, 'alert');
  await renderScreen();

  expect(screen.getByText('Vérifiée, pas arrosée')).toBeTruthy();
  expect(screen.getByText('Hier')).toBeTruthy();
  expect(screen.getAllByText('Annuler')).toHaveLength(1);

  await fireEvent.press(screen.getByLabelText('Annuler : Vérifiée, pas arrosée, hier'));
  const confirm = alert.mock.calls[0][2]?.find((button) => button.text === 'Annuler l’action');
  await act(() => confirm?.onPress?.());
  await notify();

  expect(listHistory(db, mockId).map((entry) => entry.type)).toEqual(['watered']);
  expect(getPlant(db, mockId)?.nextDue).toBe(addDays(today, 4));
  expect(screen.queryByText('Vérifiée, pas arrosée')).toBeNull();
});

it('active le suivi de l’engrais, le suspend et le reprend', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByText('Suivre l’engrais'));
  await fireEvent.press(screen.getByText('60 jours'));
  await fireEvent.press(screen.getByText('Enregistrer'));
  await notify();
  expect(screen.getByText('Tous les 60 jours')).toBeTruthy();
  expect(screen.getByText('Prévu au prochain arrosage')).toBeTruthy();

  await fireEvent.press(screen.getByText('Suspendre'));
  await notify();
  expect(screen.getByText('Suivi suspendu')).toBeTruthy();
  await fireEvent.press(screen.getByText('Reprendre'));
  await notify();
  expect(getPlant(db, mockId)?.fertilizerActive).toBe(true);
});

it('note un arrosage avec engrais sur une plante sans suivi', async () => {
  await renderScreen();
  await fireEvent.press(screen.getByLabelText('Noter un arrosage avec engrais'));
  await notify();
  expect(getPlant(db, mockId)).toMatchObject({
    lastFertilizedOn: today,
    lastWateredOn: today,
    fertilizerIntervalDays: null,
  });
});

it('annonce puis annule les deux actions d’un arrosage avec engrais', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  await renderScreen();
  await fireEvent.press(screen.getByLabelText('Noter un arrosage avec engrais'));
  await notify();

  await fireEvent.press(screen.getByLabelText('Annuler : Engrais donné, aujourd’hui'));
  expect(alert.mock.calls[0][0]).toBe('Annuler ces deux actions ?');
  expect(alert.mock.calls[0][1]).toContain('Arrosée et Engrais donné, aujourd’hui.');
  const confirm = alert.mock.calls[0][2]?.find((button) => button.text === 'Annuler l’action');
  await act(() => confirm?.onPress?.());
  expect(listHistory(db, mockId)).toEqual([]);
});
