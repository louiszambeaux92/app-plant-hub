/**
 * @jest-environment node
 */
import { listHistory, recordAction, undoEvents, undoLastAction } from './care-repository';
import {
  closeInfestation,
  listInfestations,
  openInfestation,
  setControlInterval,
} from './infestation-repository';
import { createPlant, getPlant } from './plant-repository';
import { createTestDatabase } from './test-database';

const today = '2027-01-01';
const report = { pest: 'thrips', intervalDays: 7 };

function setup() {
  const { db, context } = createTestDatabase();
  // Une horloge qui avance : deux gestes n'ont jamais le même horodatage.
  let tick = 0;
  const clock = { ...context, now: () => new Date(Date.UTC(2027, 0, 1, 10, 0, tick++)) };
  const id = createPlant(
    db,
    clock,
    { name: 'Monstera', roomId: null, intervalDays: 14, lastWateredDaysAgo: 0 },
    today,
  );
  const plant = () => getPlant(db, id)!;
  const treat = () => recordAction(db, clock, plant().treatmentTaskId!, { type: 'treated' }, today);
  return { db, context: clock, id, plant, treat };
}

it('met la plante à traiter le jour du signalement', () => {
  const { db, context, id, plant } = setup();
  expect(openInfestation(db, context, id, report, today)).toBe(true);
  expect(plant()).toMatchObject({ pest: 'thrips', treatmentNextDue: today, nextDue: '2027-01-15' });
});

it('ne garde qu’une infestation ouverte par plante', () => {
  const { db, context, id, plant } = setup();
  openInfestation(db, context, id, report, today);
  expect(openInfestation(db, context, id, { pest: 'pucerons', intervalDays: 3 }, today)).toBe(
    false,
  );
  expect(plant()).toMatchObject({ pest: 'thrips', treatmentIntervalDays: 7 });
  expect(listInfestations(db, id)).toHaveLength(1);
});

it('replanifie après un traitement, rattaché au nuisible, et s’annule', () => {
  const { db, context, id, plant, treat } = setup();
  openInfestation(db, context, id, report, today);
  const eventId = treat();
  expect(plant()).toMatchObject({ treatmentNextDue: '2027-01-08', lastTreatedOn: today });
  expect(listHistory(db, id)[0]).toMatchObject({ type: 'treated', pest: 'thrips' });

  expect(undoEvents(db, context, [eventId])).toBe(1);
  expect(plant()).toMatchObject({ treatmentNextDue: today, lastTreatedOn: null });
});

it('arrête le rappel à la clôture, dont les soins ne s’annulent plus', () => {
  const { db, context, id, plant, treat } = setup();
  openInfestation(db, context, id, report, today);
  const eventId = treat();
  closeInfestation(db, context, id, today);

  expect(plant()).toMatchObject({ pest: null, treatmentNextDue: null });
  expect(listInfestations(db, id)[0].closedOn).toBe(today);
  expect(undoEvents(db, context, [eventId])).toBe(0);
  expect(undoLastAction(db, context, plant().treatmentTaskId!)).toBe(false);
  expect(treat).toThrow('Aucune infestation ouverte');
});

it('change le rythme en repartant du dernier traitement', () => {
  const { db, context, id, plant, treat } = setup();
  openInfestation(db, context, id, report, today);
  setControlInterval(db, context, id, 3);
  expect(plant()).toMatchObject({ treatmentIntervalDays: 3, treatmentNextDue: today });

  treat();
  setControlInterval(db, context, id, 14);
  expect(plant().treatmentNextDue).toBe('2027-01-15');
});

it('ouvre une nouvelle infestation après une clôture', () => {
  const { db, context, id, plant } = setup();
  openInfestation(db, context, id, report, today);
  closeInfestation(db, context, id, today);
  openInfestation(db, context, id, { pest: 'pucerons', intervalDays: 3 }, today);

  expect(plant()).toMatchObject({ pest: 'pucerons', treatmentNextDue: today, lastTreatedOn: null });
  expect(listInfestations(db, id)).toHaveLength(2);
});
