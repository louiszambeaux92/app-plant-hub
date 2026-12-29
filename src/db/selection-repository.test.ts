/**
 * @jest-environment node
 */
import { listHistory, undoEvents } from './care-repository';
import { setFertilizer, setFertilizerActive } from './fertilizer-repository';
import { createPlant, getPlant, type NewPlant } from './plant-repository';
import {
  feedPlants,
  openInfestations,
  setFertilizers,
  setWateringIntervals,
  waterPlants,
} from './selection-repository';
import { createTestDatabase } from './test-database';

const today = '2027-01-01';

function setup() {
  const { db, context } = createTestDatabase();
  // Une horloge qui avance : deux gestes n'ont jamais le même horodatage.
  let tick = 0;
  const clock = { ...context, now: () => new Date(Date.UTC(2027, 0, 1, 10, 0, tick++)) };
  const add = (name: string, plant: Partial<NewPlant> = {}) =>
    createPlant(
      db,
      clock,
      { name, roomId: null, intervalDays: 14, lastWateredDaysAgo: null, ...plant },
      today,
    );
  const get = (id: string) => getPlant(db, id)!;
  return { db, context: clock, add, get };
}

it('arrose toutes les plantes choisies, sauf celles déjà arrosées aujourd’hui', () => {
  const { db, context, add, get } = setup();
  const monstera = add('Monstera');
  const pothos = add('Pothos', { lastWateredDaysAgo: 0 });
  const cactus = add('Cactus', { intervalDays: null });
  const autre = add('Ficus');

  const result = waterPlants(db, context, [monstera, pothos, cactus], today);

  expect(result).toMatchObject({ watered: 2, fed: 0 });
  expect(get(monstera)).toMatchObject({ lastWateredOn: today, nextDue: '2027-01-15' });
  expect(get(cactus)).toMatchObject({ lastWateredOn: today, nextDue: null });
  expect(listHistory(db, pothos)).toHaveLength(1);
  expect(get(autre).lastWateredOn).toBeNull();
});

it('annule l’ensemble des arrosages', () => {
  const { db, context, add, get } = setup();
  const ids = [add('Monstera'), add('Pothos')];

  const { eventIds } = waterPlants(db, context, ids, today);
  undoEvents(db, context, eventIds);

  for (const id of ids) expect(get(id)).toMatchObject({ lastWateredOn: null, nextDue: today });
});

it('note seulement l’engrais sur une plante déjà arrosée aujourd’hui, et annule le tout', () => {
  const { db, context, add, get } = setup();
  const monstera = add('Monstera', { fertilizer: { intervalDays: 30, lastFedDaysAgo: null } });
  const pothos = add('Pothos', { lastWateredDaysAgo: 0 });

  const result = feedPlants(db, context, [monstera, pothos], today);

  expect(result).toMatchObject({ watered: 1, fed: 2 });
  expect(get(monstera).fertilizerNextDue).toBe('2027-01-31');
  // Sans suivi : l'apport est noté, sans activer de rythme.
  expect(get(pothos)).toMatchObject({ lastFertilizedOn: today, fertilizerIntervalDays: null });

  undoEvents(db, context, result.eventIds);
  expect(get(monstera).lastFertilizedOn).toBeNull();
  expect(get(pothos)).toMatchObject({ lastFertilizedOn: null, lastWateredOn: today });
});

it('change le rythme en repartant de la dernière action de chaque plante', () => {
  const { db, context, add, get } = setup();
  const monstera = add('Monstera', { lastWateredDaysAgo: 2 });
  const pothos = add('Pothos');

  setWateringIntervals(db, context, [monstera, pothos], 7, today);

  expect(get(monstera)).toMatchObject({ intervalDays: 7, nextDue: '2027-01-06' });
  expect(get(pothos)).toMatchObject({ intervalDays: 7, nextDue: '2027-01-08' });
});

it('remplace le réglage de l’engrais, garde le dernier apport et reprend un suivi suspendu', () => {
  const { db, context, add, get } = setup();
  const monstera = add('Monstera');
  setFertilizer(db, context, monstera, { intervalDays: 60, lastFedDaysAgo: 10 }, today);
  setFertilizerActive(db, context, monstera, false);
  const pothos = add('Pothos');

  setFertilizers(db, context, [monstera, pothos], 15, today);

  expect(get(monstera)).toMatchObject({
    fertilizerIntervalDays: 15,
    fertilizerActive: true,
    lastFertilizedOn: '2026-12-22',
    fertilizerNextDue: '2027-01-06',
  });
  expect(get(pothos)).toMatchObject({ fertilizerIntervalDays: 15, fertilizerNextDue: null });
});

it('ouvre une infestation par plante, sans toucher à celles déjà ouvertes', () => {
  const { db, context, add, get } = setup();
  const monstera = add('Monstera');
  const pothos = add('Pothos');
  openInfestations(db, context, [monstera], { pest: 'thrips', intervalDays: 7 }, today);

  openInfestations(db, context, [monstera, pothos], { pest: 'pucerons', intervalDays: 3 }, today);

  expect(get(monstera)).toMatchObject({ pest: 'thrips', treatmentIntervalDays: 7 });
  expect(get(pothos)).toMatchObject({ pest: 'pucerons', treatmentNextDue: today });
});

it('ignore une plante supprimée entre-temps', () => {
  const { db, context, add } = setup();
  const monstera = add('Monstera');

  expect(waterPlants(db, context, [monstera, 'disparue'], today).watered).toBe(1);
});

it('n’enregistre rien si une plante échoue', () => {
  const { db, context, add, get } = setup();
  const ids = [add('Monstera'), add('Pothos')];
  let calls = 0;
  const failing = {
    ...context,
    newId: () => {
      if (++calls > 1) throw new Error('panne');
      return context.newId();
    },
  };

  expect(() => waterPlants(db, failing, ids, today)).toThrow('panne');
  for (const id of ids) expect(get(id).lastWateredOn).toBeNull();
});
