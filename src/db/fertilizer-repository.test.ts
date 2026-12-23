/**
 * @jest-environment node
 */
import { listHistory, undoEvents, undoGesture } from './care-repository';
import {
  recordFertilizedWatering,
  setFertilizer,
  setFertilizerActive,
} from './fertilizer-repository';
import { createPlant, getPlant } from './plant-repository';
import { createTestDatabase } from './test-database';

const today = '2027-01-01';

function setup(lastWateredDaysAgo: number | null = null) {
  const { db, context } = createTestDatabase();
  // Une horloge qui avance : deux gestes n'ont jamais le même horodatage.
  let tick = 0;
  const clock = { ...context, now: () => new Date(Date.UTC(2027, 0, 1, 10, 0, tick++)) };
  const id = createPlant(
    db,
    clock,
    { name: 'Monstera', roomId: null, intervalDays: 14, lastWateredDaysAgo },
    today,
  );
  const plant = () => getPlant(db, id)!;
  return { db, context: clock, id, plant };
}

it('n’a pas de suivi par défaut', () => {
  const { plant } = setup();
  expect(plant()).toMatchObject({
    fertilizerIntervalDays: null,
    fertilizerNextDue: null,
    lastFertilizedOn: null,
  });
});

it('active le suivi avec le dernier apport indiqué', () => {
  const { db, context, id, plant } = setup();
  setFertilizer(db, context, id, { intervalDays: 30, lastFedDaysAgo: 10 }, today);
  expect(plant()).toMatchObject({
    fertilizerIntervalDays: 30,
    fertilizerActive: true,
    lastFertilizedOn: '2026-12-22',
    fertilizerNextDue: '2027-01-21',
    // L'arrosage n'est pas touché.
    nextDue: today,
  });
});

it('laisse l’engrais à donner quand le dernier apport est inconnu', () => {
  const { db, context, id, plant } = setup();
  setFertilizer(db, context, id, { intervalDays: 30, lastFedDaysAgo: null }, today);
  expect(plant()).toMatchObject({ fertilizerNextDue: null, lastFertilizedOn: null });
});

it('change le rythme d’après le dernier apport connu', () => {
  const { db, context, id, plant } = setup();
  setFertilizer(db, context, id, { intervalDays: 30, lastFedDaysAgo: 10 }, today);
  setFertilizer(db, context, id, { intervalDays: 15, lastFedDaysAgo: null }, today);
  expect(plant().fertilizerNextDue).toBe('2027-01-06');
});

it('suspend sans perdre le rythme, et reprend au nouveau réglage', () => {
  const { db, context, id, plant } = setup();
  setFertilizer(db, context, id, { intervalDays: 30, lastFedDaysAgo: null }, today);
  setFertilizerActive(db, context, id, false);
  expect(plant()).toMatchObject({ fertilizerIntervalDays: 30, fertilizerActive: false });
  setFertilizer(db, context, id, { intervalDays: 60, lastFedDaysAgo: null }, today);
  expect(plant().fertilizerActive).toBe(true);
});

it('note arrosage et engrais d’un geste, et les annule ensemble', () => {
  const { db, context, id, plant } = setup();
  setFertilizer(db, context, id, { intervalDays: 30, lastFedDaysAgo: null }, today);
  const { eventIds } = recordFertilizedWatering(db, context, id, today);
  expect(eventIds).toHaveLength(2);
  expect(plant()).toMatchObject({
    nextDue: '2027-01-15',
    fertilizerNextDue: '2027-01-31',
    lastWateredOn: today,
    lastFertilizedOn: today,
  });

  expect(undoGesture(db, context, eventIds[1])).toBe(2);
  expect(plant()).toMatchObject({
    nextDue: today,
    fertilizerNextDue: null,
    lastWateredOn: null,
    lastFertilizedOn: null,
  });
});

it('note l’engrais seul si la plante est déjà arrosée aujourd’hui', () => {
  const { db, context, id } = setup(0);
  expect(recordFertilizedWatering(db, context, id, today)).toMatchObject({
    watered: false,
    fed: true,
  });
  expect(listHistory(db, id).map((entry) => entry.type)).toEqual(['fertilized', 'watered']);
  // Une seconde fois le même jour : plus rien à noter.
  expect(recordFertilizedWatering(db, context, id, today).eventIds).toEqual([]);
});

it('note un apport sans suivi, sans activer de rythme', () => {
  const { db, context, id, plant } = setup();
  const { eventIds } = recordFertilizedWatering(db, context, id, today);
  expect(plant()).toMatchObject({
    fertilizerIntervalDays: null,
    fertilizerNextDue: null,
    lastFertilizedOn: today,
  });
  expect(undoEvents(db, context, eventIds)).toBe(2);
});

it('crée une plante avec son engrais', () => {
  const { db, context } = setup();
  const id = createPlant(
    db,
    context,
    {
      name: 'Pothos',
      roomId: null,
      intervalDays: 7,
      lastWateredDaysAgo: null,
      fertilizer: { intervalDays: 30, lastFedDaysAgo: 0 },
    },
    today,
  );
  expect(getPlant(db, id)).toMatchObject({
    fertilizerIntervalDays: 30,
    lastFertilizedOn: today,
    fertilizerNextDue: '2027-01-31',
  });
});

it('ne note que l’arrosage quand l’apport du jour est déjà noté', () => {
  const { db, context, id } = setup(5);
  setFertilizer(db, context, id, { intervalDays: 30, lastFedDaysAgo: 0 }, today);
  expect(recordFertilizedWatering(db, context, id, today)).toMatchObject({
    watered: true,
    fed: false,
  });
});

it('ne lie pas l’arrosage et l’apport saisis à l’ajout, même avec une horloge figée', () => {
  const { db, context } = createTestDatabase();
  const frozen = { ...context, now: () => new Date(Date.UTC(2027, 0, 1, 10)) };
  const id = createPlant(
    db,
    frozen,
    {
      name: 'Monstera',
      roomId: null,
      intervalDays: 14,
      lastWateredDaysAgo: 0,
      fertilizer: { intervalDays: 30, lastFedDaysAgo: 0 },
    },
    today,
  );
  const watered = listHistory(db, id).find((entry) => entry.type === 'watered')!;
  expect(undoGesture(db, frozen, watered.id)).toBe(1);
  expect(listHistory(db, id).map((entry) => entry.type)).toEqual(['fertilized']);
});
