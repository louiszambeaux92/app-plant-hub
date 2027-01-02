import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import TodayScreen from '@/app/(tabs)/index';
import { listHistory, recordAction, undoLastAction } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { openInfestation } from '@/db/infestation-repository';
import { createPlant, getPlant, type NewPlant } from '@/db/plant-repository';
import { createRoom } from '@/db/room-repository';
import { plants, rooms } from '@/db/schema';
import { addDays, toDay } from '@/domain/dates';
import { UndoProvider } from '@/features/undo/UndoProvider';

// Écran testé ici : tout fichier de src/app devient une route.
jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
// La base de test ne signale pas ses changements : un test peut le faire à sa place.
const mockListeners = new Set<(event: { tableName: string }) => void>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: { tableName: string }) => void) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));
let mockParams: { tournee?: string } = {};
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), setParams: jest.fn() },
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
  jest.mocked(router.navigate).mockClear();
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
  expect(screen.getByText('Ajouter')).toBeTruthy();
  add({ name: 'Monstera', intervalDays: 3, lastWateredDaysAgo: 5 });
  await renderScreen();
  expect(screen.getAllByText('Ajouter').length).toBeGreaterThan(0);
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
  expect(screen.getByText('4 plantes vous attendent')).toBeTruthy();
  expect(screen.getByLabelText('À vérifier 4')).toBeTruthy();
  expect(screen.getAllByRole('header').map((header) => header.props.children)).toEqual([
    'Aujourd’hui',
    'Salon',
    'Chambre',
    'Sans pièce',
  ]);
  const cards = screen.getAllByRole('button').filter((button) => button.props.accessibilityHint);
  expect(cards.map((card) => card.props.accessibilityLabel)).toEqual([
    'Calathea, À vérifier depuis 3 jours',
    'Monstera, À vérifier aujourd’hui',
    'Hoya, À vérifier aujourd’hui',
    'Pothos, À vérifier aujourd’hui',
  ]);
  expect(screen.queryByText('Ficus')).toBeNull();
});

it('ouvre la vérification d’un appui sur une carte', async () => {
  const id = add({ name: 'Monstera' });
  await renderScreen();
  await fireEvent.press(screen.getByLabelText('Monstera, À vérifier aujourd’hui'));
  expect(router.navigate).toHaveBeenCalledWith({ pathname: '/plants/[id]/check', params: { id } });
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
  const water = (name: string) =>
    fireEvent.press(screen.getByLabelText(new RegExp(`^${name} : arros(er|ée)$`)));
  const skip = (name: string) =>
    fireEvent.press(screen.getByLabelText(`${name} : pas besoin d’arroser`));
  const startRound = () => fireEvent.press(screen.getByText('Commencer mes vérifications'));
  const next = () => screen.getByRole('button', { name: 'Pièce suivante' });

  it('commence par la première pièce, sans rien de noté par défaut', async () => {
    await renderScreen();
    await startRound();
    expect(screen.getByText('Pièce 1 sur 2')).toBeTruthy();
    expect(screen.getByText('0 sur 2 notées')).toBeTruthy();
    expect(screen.getByLabelText('Monstera, À vérifier aujourd’hui')).toBeTruthy();
    expect(screen.getByLabelText('Calathea, À vérifier aujourd’hui')).toBeTruthy();
    expect(screen.queryByLabelText(/^Pothos, /)).toBeNull();
    expect(screen.queryByText(/✓/)).toBeNull();
    expect(screen.queryByText('Toutes arrosées')).toBeNull();
    expect(history('monstera')).toEqual([]);
  });

  it('note l’arrosage d’un appui sur « Arroser » et l’annule d’un second', async () => {
    await renderScreen();
    await startRound();
    await water('Monstera');
    expect(due('monstera')).toBe(addDays(today, 14));
    expect(screen.getByLabelText('Monstera, ✓ Arrosée')).toBeTruthy();
    expect(screen.getByText('1 sur 2 notées')).toBeTruthy();

    await water('Monstera');
    expect(due('monstera')).toBe(today);
    expect(history('monstera')).toEqual([]);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('dit ce qu’il faut faire, puis ce qui a été fait', async () => {
    await renderScreen();
    await startRound();
    expect(screen.queryByText('Arrosée')).toBeNull();
    await water('Monstera');
    expect(screen.getByText('Arrosée')).toBeTruthy();
    expect(screen.getByLabelText('Monstera : arrosée')).toBeSelected();
  });

  it('ne rend pas la photo pressable : seuls les deux boutons notent la plante', async () => {
    await renderScreen();
    await startRound();
    // Hors tournée, la carte est un bouton qui ouvre la vérification ; ici elle ne l'est plus.
    expect(card('Monstera').props.accessibilityRole).toBeUndefined();
    expect(screen.getByLabelText('Monstera : arroser')).toBeTruthy();
    expect(screen.getByLabelText('Monstera : pas besoin d’arroser')).toBeTruthy();
  });

  it('« Pas besoin » note une vérification, et « Arrosée » la remplace', async () => {
    await renderScreen();
    await startRound();
    await skip('Calathea');
    expect(due('calathea')).toBe(addDays(today, 3));
    expect(screen.getByLabelText('Calathea, ✓ Vérifiée, revoir dans 3 j')).toBeTruthy();

    await water('Calathea');
    expect(due('calathea')).toBe(addDays(today, 7));
    expect(history('calathea')).toEqual(['watered']);
  });

  it('ne passe à la pièce suivante qu’une fois chaque plante notée', async () => {
    await renderScreen();
    await startRound();
    expect(next()).toBeDisabled();
    expect(screen.getByText('Notez chaque plante pour passer à la pièce suivante.')).toBeTruthy();
    await water('Monstera');
    expect(next()).toBeDisabled();
    await skip('Calathea');
    expect(next()).toBeEnabled();

    await fireEvent.press(next());
    expect(screen.getByText('Pièce 2 sur 2')).toBeTruthy();
    expect(screen.getByLabelText('Pothos, À vérifier aujourd’hui')).toBeTruthy();
    expect(screen.queryByLabelText(/^Monstera, /)).toBeNull();
    // Dernière pièce : « Terminer » remplace « Pièce suivante », avec la même condition.
    expect(screen.queryByText('Pièce suivante')).toBeNull();
    expect(screen.getByRole('button', { name: 'Terminer' })).toBeDisabled();
  });

  it('termine sur un bilan, puis revient à Aujourd’hui', async () => {
    await renderScreen();
    await startRound();
    await water('Monstera');
    await skip('Calathea');
    await fireEvent.press(next());
    await water('Pothos');
    await fireEvent.press(screen.getByText('Terminer'));

    expect(screen.getByText('Tournée terminée')).toBeTruthy();
    expect(screen.getByText('2 arrosées, 1 vérifiée.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Retour à Aujourd’hui'));
    expect(screen.queryByText('Tournée terminée')).toBeNull();
    // Le test ne reçoit pas les signaux de la base : la liste n'est pas relue, seul l'écran change.
    expect(screen.getByText('Commencer mes vérifications')).toBeTruthy();
  });

  it('une pièce seule se termine directement', async () => {
    db.delete(plants).run();
    db.delete(rooms).run();
    ids = { solo: add({ name: 'Solo' }) };
    await renderScreen();
    await startRound();
    expect(screen.getByText('Pièce 1 sur 1')).toBeTruthy();
    await water('Solo');
    await fireEvent.press(screen.getByText('Terminer'));
    expect(screen.getByText('Tournée terminée')).toBeTruthy();
  });

  it('quitter garde les plantes déjà notées et laisse les autres à voir', async () => {
    await renderScreen();
    await startRound();
    await water('Monstera');
    await fireEvent.press(screen.getByText('Quitter'));
    expect(screen.getByText('Commencer mes vérifications')).toBeTruthy();
    expect(due('monstera')).toBe(addDays(today, 14));
    expect(due('calathea')).toBe(today);
  });
});

describe('sélection', () => {
  let monstera: string;
  let pothos: string;

  beforeEach(() => {
    monstera = add({ name: 'Monstera' });
    pothos = add({ name: 'Pothos' });
  });

  const card = (name: string) => screen.getByLabelText(new RegExp(`^${name}, `));
  const select = (name: string) => fireEvent(card(name), 'longPress');

  it('commence par un appui long, sans lancer la tournée', async () => {
    await renderScreen();
    await select('Pothos');
    expect(screen.getByText('1 plante')).toBeTruthy();
    expect(card('Pothos')).toBeChecked();
    expect(card('Monstera')).not.toBeChecked();
    expect(screen.queryByText(/^Pièce 1 sur/)).toBeNull();
    expect(screen.queryByText('Commencer mes vérifications')).toBeNull();

    await fireEvent.press(card('Monstera'));
    expect(screen.getByText('2 plantes')).toBeTruthy();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('se termine en décochant la dernière plante', async () => {
    await renderScreen();
    await select('Pothos');
    await fireEvent.press(card('Pothos'));
    expect(screen.getByText('Commencer mes vérifications')).toBeTruthy();
    expect(screen.queryByText('Noter un arrosage')).toBeNull();
  });

  it('« Tout sélectionner » prend toutes les plantes à voir, même sous le filtre « Engrais »', async () => {
    add({ name: 'Ficus', fertilizer: { intervalDays: 30, lastFedDaysAgo: null } });
    await renderScreen();
    await fireEvent.press(screen.getByLabelText('Engrais 1'));
    await select('Ficus');
    await fireEvent.press(screen.getByText('Tout sélectionner'));
    expect(screen.getByText('3 plantes')).toBeTruthy();
  });

  it('arrose toutes les plantes, puis annule l’ensemble', async () => {
    await renderScreen();
    await select('Pothos');
    await fireEvent.press(screen.getByText('Tout sélectionner'));
    await fireEvent.press(screen.getByText('Noter un arrosage'));

    expect(getPlant(db, monstera)?.lastWateredOn).toBe(today);
    expect(getPlant(db, pothos)?.lastWateredOn).toBe(today);
    expect(screen.getByText('2 plantes arrosées')).toBeTruthy();
    expect(screen.queryByText('Tout sélectionner')).toBeNull();

    await fireEvent.press(screen.getByText('Annuler'));
    expect(getPlant(db, monstera)?.lastWateredOn).toBeNull();
    expect(getPlant(db, pothos)?.lastWateredOn).toBeNull();
  });

  it('ne change le rythme qu’après le récapitulatif', async () => {
    await renderScreen();
    await select('Pothos');
    await fireEvent.press(screen.getByText('Régler l’arrosage'));
    await fireEvent.press(screen.getByText('21 jours'));
    expect(getPlant(db, pothos)?.intervalDays).toBe(14);

    await fireEvent.press(screen.getByText('Appliquer à 1 plante'));
    expect(getPlant(db, pothos)?.intervalDays).toBe(21);
    expect(getPlant(db, monstera)?.intervalDays).toBe(14);
    expect(screen.queryByText('Appliquer à 1 plante')).toBeNull();
  });

  it('règle l’engrais des plantes choisies', async () => {
    await renderScreen();
    await select('Pothos');
    await fireEvent.press(screen.getByText('Régler l’engrais'));
    await fireEvent.press(screen.getByText('Appliquer à 1 plante'));
    expect(getPlant(db, pothos)?.fertilizerIntervalDays).toBe(30);
    expect(getPlant(db, monstera)?.fertilizerIntervalDays).toBeNull();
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

describe('soin', () => {
  const report = { pest: 'thrips', intervalDays: 7 };
  const infest = (name: string, plant: Partial<NewPlant> = {}) => {
    const id = add({ name, ...plant });
    openInfestation(db, context, id, report, today);
    return id;
  };

  it('montre une plante à traiter sans arrosage prévu, et la filtre', async () => {
    infest('Monstera', { lastWateredDaysAgo: 0 });
    add({ name: 'Pothos' });
    await renderScreen();
    expect(screen.getByLabelText('Monstera, Soin : thrips')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Soin 1'));
    expect(screen.queryByText('Pothos')).toBeNull();
  });

  it('ne passe à la suite qu’une fois l’arrosage et le soin notés', async () => {
    const id = infest('Monstera');
    await renderScreen();
    await fireEvent.press(screen.getByText('Commencer mes vérifications'));
    const finish = () => screen.getByRole('button', { name: 'Terminer' });

    await fireEvent.press(screen.getByLabelText(/^Monstera : arros(er|ée)$/));
    expect(finish()).toBeDisabled();
    await fireEvent.press(screen.getByLabelText(/^Monstera : trait(er|ée)$/));
    expect(finish()).toBeEnabled();
    expect(getPlant(db, id)).toMatchObject({ lastTreatedOn: today });

    await fireEvent.press(screen.getByLabelText(/^Monstera : trait(er|ée)$/));
    expect(getPlant(db, id)).toMatchObject({ lastTreatedOn: null, treatmentNextDue: today });
  });

  it('ne propose pas les boutons d’arrosage pour un soin seul, et le résume', async () => {
    const id = infest('Monstera', { lastWateredDaysAgo: 0 });
    await renderScreen();
    await fireEvent.press(screen.getByText('Commencer mes vérifications'));
    expect(screen.queryByLabelText('Monstera : arroser')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Monstera : soin plus tard'));
    expect(getPlant(db, id)?.treatmentNextDue).toBe(addDays(today, 1));
    await fireEvent.press(screen.getByText('Terminer'));
    expect(screen.getByText('1 soin à demain.')).toBeTruthy();
  });

  it('retire la marque d’un soin annulé ailleurs, et le note de nouveau', async () => {
    const id = infest('Monstera');
    await renderScreen();
    await fireEvent.press(screen.getByText('Commencer mes vérifications'));
    await fireEvent.press(screen.getByLabelText(/^Monstera : trait(er|ée)$/));
    undoLastAction(db, context, getPlant(db, id)?.treatmentTaskId ?? '');

    await fireEvent.press(screen.getByLabelText(/^Monstera : trait(er|ée)$/));
    expect(getPlant(db, id)?.lastTreatedOn).toBe(today);
  });

  it('signale un nuisible pendant la tournée et ajoute son soin à noter', async () => {
    const id = add({ name: 'Monstera' });
    await renderScreen();
    await fireEvent.press(screen.getByText('Commencer mes vérifications'));
    await fireEvent.press(screen.getByLabelText(/^Monstera : arros(er|ée)$/));
    await fireEvent.press(screen.getByLabelText('Monstera : signaler un nuisible'));
    await fireEvent.press(screen.getByText('Thrips'));
    await fireEvent.press(screen.getByRole('button', { name: 'Signaler' }));
    await act(async () => {
      mockListeners.forEach((listener) => listener({ tableName: 'infestations' }));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(getPlant(db, id)).toMatchObject({ pest: 'thrips' });
    expect(screen.getByRole('button', { name: 'Terminer' })).toBeDisabled();
    await fireEvent.press(screen.getByLabelText(/^Monstera : trait(er|ée)$/));
    expect(screen.getByRole('button', { name: 'Terminer' })).toBeEnabled();
  });

  it('signale un nuisible sur toute la sélection', async () => {
    const monstera = add({ name: 'Monstera' });
    const pothos = add({ name: 'Pothos' });
    await renderScreen();
    await fireEvent(screen.getByLabelText(/^Pothos, /), 'longPress');
    await fireEvent.press(screen.getByText('Tout sélectionner'));
    await fireEvent.press(screen.getByText('Signaler un nuisible'));
    await fireEvent.press(screen.getByText('Cochenilles'));
    await fireEvent.press(screen.getByText('Appliquer à 2 plantes'));
    for (const id of [monstera, pothos]) {
      expect(getPlant(db, id)).toMatchObject({ pest: 'cochenilles', treatmentNextDue: today });
    }
  });
});

describe('engrais', () => {
  const fed = { intervalDays: 30, lastFedDaysAgo: null };

  it('filtre les plantes à voir qui attendent de l’engrais', async () => {
    add({ name: 'Monstera', fertilizer: fed });
    add({ name: 'Pothos' });
    await renderScreen();
    expect(screen.getByLabelText('Monstera, À vérifier aujourd’hui, engrais prévu')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Engrais 1'));
    expect(screen.queryByText('Pothos')).toBeNull();
    await fireEvent.press(screen.getByLabelText('À vérifier 2'));
    expect(screen.getByText('Pothos')).toBeTruthy();
  });

  it('note « Avec engrais » pendant la tournée, et l’annule d’un second appui', async () => {
    const id = add({ name: 'Monstera', fertilizer: fed });
    await renderScreen();
    await fireEvent.press(screen.getByText('Commencer mes vérifications'));

    await fireEvent.press(screen.getByLabelText('Monstera : arroser avec engrais'));
    expect(listHistory(db, id)).toHaveLength(2);
    expect(getPlant(db, id)).toMatchObject({ lastWateredOn: today, lastFertilizedOn: today });

    // Remplacer par « Arrosée » efface l'engrais.
    await fireEvent.press(screen.getByLabelText(/^Monstera : arros(er|ée)$/));
    expect(listHistory(db, id).map((entry) => entry.type)).toEqual(['watered']);

    await fireEvent.press(screen.getByLabelText(/^Monstera : arros(er|ée)$/));
    expect(listHistory(db, id)).toEqual([]);
  });
});

it('note un apport pendant la tournée, même sans suivi de l’engrais', async () => {
  const id = add({ name: 'Monstera' });
  await renderScreen();
  await fireEvent.press(screen.getByText('Commencer mes vérifications'));
  await fireEvent.press(screen.getByLabelText('Monstera : arroser avec engrais'));
  expect(listHistory(db, id).map((entry) => entry.type)).toContain('fertilized');
  await fireEvent.press(screen.getByLabelText('Monstera : arrosée avec engrais'));
  expect(listHistory(db, id)).toEqual([]);
});
