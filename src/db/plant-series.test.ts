import { recordAction } from './care-repository';
import { createPlant, getPlant, spreadFirstDues, type NewPlant } from './plant-repository';
import { createTestDatabase } from './test-database';

const today = '2027-01-01';
const plant: NewPlant = {
  name: 'Pothos',
  roomId: null,
  intervalDays: 14,
  lastWateredDaysAgo: null,
};

it('répartit les premiers rappels, sans toucher aux plantes déjà notées ou sans rythme', () => {
  const { db, context } = createTestDatabase();
  const add = (changes: Partial<NewPlant> = {}) =>
    createPlant(db, context, { ...plant, ...changes }, today);
  const first = add();
  const noted = add();
  recordAction(db, context, getPlant(db, noted)!.wateringTaskId!, { type: 'watered' }, today);
  const silent = add({ intervalDays: null });
  const last = add();

  spreadFirstDues(db, context, [first, noted, silent, last], today);

  expect([first, noted, silent, last].map((id) => getPlant(db, id)!.nextDue)).toEqual([
    '2027-01-01',
    '2027-01-15',
    null,
    '2027-01-08',
  ]);
});

it('étale séparément chaque rythme', () => {
  const { db, context } = createTestDatabase();
  const ids = [14, 7, 14, 7].map((intervalDays) =>
    createPlant(db, context, { ...plant, intervalDays }, today),
  );

  spreadFirstDues(db, context, ids, today);

  expect(ids.map((id) => getPlant(db, id)!.nextDue)).toEqual([
    '2027-01-01',
    '2027-01-01',
    '2027-01-08',
    '2027-01-04',
  ]);
});
