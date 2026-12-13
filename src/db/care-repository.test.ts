/**
 * @jest-environment node
 */
import BetterSqlite3 from 'better-sqlite3';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import {
  listHistory,
  recordAction,
  recordActions,
  replaceAction,
  undoEvents,
  undoLastAction,
} from './care-repository';
import * as schema from './schema';
import type { Context } from './types';

function setup() {
  const sqlite = new BetterSqlite3(':memory:');
  sqlite.pragma('foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: 'src/db/migrations' });

  let counter = 0;
  const context: Context = {
    newId: () => `event-${++counter}`,
    now: () => new Date('2027-01-01T10:00:00Z'),
  };

  const updatedAt = '2027-01-01T00:00:00Z';
  db.insert(schema.plants).values({ id: 'p1', name: 'Monstera', updatedAt }).run();
  db.insert(schema.tasks)
    .values({
      id: 't1',
      plantId: 'p1',
      kind: 'watering',
      intervalDays: 14,
      nextDue: '2027-01-01',
      updatedAt,
    })
    .run();

  db.insert(schema.plants).values({ id: 'p2', name: 'Pothos', updatedAt }).run();
  db.insert(schema.tasks)
    .values({
      id: 't2',
      plantId: 'p2',
      kind: 'watering',
      intervalDays: 7,
      nextDue: '2026-12-30',
      updatedAt,
    })
    .run();

  const dueOf = (taskId: string) =>
    db.select().from(schema.tasks).where(eq(schema.tasks.id, taskId)).get()?.nextDue;
  const nextDue = () => dueOf('t1');
  const history = () => db.select().from(schema.events).all();
  return { db, context, nextDue, dueOf, history };
}

it('enregistre l’action et replanifie', () => {
  const { db, context, nextDue, history } = setup();
  recordAction(db, context, 't1', { type: 'checked', delayDays: 3 }, '2027-01-01');
  expect(nextDue()).toBe('2027-01-04');
  recordAction(db, context, 't1', { type: 'watered' }, '2027-01-04');
  expect(nextDue()).toBe('2027-01-18');
  expect(history().map((event) => event.type)).toEqual(['checked', 'watered']);
});

it('annule les actions en commençant par la dernière', () => {
  const { db, context, nextDue, history } = setup();
  recordAction(db, context, 't1', { type: 'checked', delayDays: 3 }, '2027-01-01');
  recordAction(db, context, 't1', { type: 'watered' }, '2027-01-04');

  expect(undoLastAction(db, context, 't1')).toBe(true);
  expect(nextDue()).toBe('2027-01-04');
  expect(undoLastAction(db, context, 't1')).toBe(true);
  expect(nextDue()).toBe('2027-01-01');
  expect(history()).toHaveLength(0);
  expect(undoLastAction(db, context, 't1')).toBe(false);
});

it('n’écrit rien si l’action est refusée', () => {
  const { db, context, nextDue, history } = setup();
  expect(() => recordAction(db, context, 't1', { type: 'treated' }, '2027-01-01')).toThrow();
  expect(nextDue()).toBe('2027-01-01');
  expect(history()).toHaveLength(0);
});

it('supprime tâches et historique avec la plante', () => {
  const { db, context, history } = setup();
  recordAction(db, context, 't1', { type: 'watered' }, '2027-01-01');
  db.delete(schema.plants).run();
  expect(db.select().from(schema.tasks).all()).toHaveLength(0);
  expect(history()).toHaveLength(0);
});

describe('recordActions', () => {
  it('arrose plusieurs plantes d’un coup, chacune selon son rythme', () => {
    const { db, context, dueOf, history } = setup();
    const ids = recordActions(db, context, ['t1', 't2'], { type: 'watered' }, '2027-01-01');
    expect(ids).toHaveLength(2);
    expect(dueOf('t1')).toBe('2027-01-15');
    expect(dueOf('t2')).toBe('2027-01-08');
    expect(history()).toHaveLength(2);
  });

  it('n’écrit rien si une des tâches est introuvable', () => {
    const { db, context, dueOf, history } = setup();
    expect(() =>
      recordActions(db, context, ['t1', 'inconnue'], { type: 'watered' }, '2027-01-01'),
    ).toThrow();
    expect(dueOf('t1')).toBe('2027-01-01');
    expect(history()).toHaveLength(0);
  });
});

describe('undoEvents', () => {
  it('annule ensemble les actions d’une sélection', () => {
    const { db, context, dueOf, history } = setup();
    const ids = recordActions(db, context, ['t1', 't2'], { type: 'watered' }, '2027-01-01');
    expect(undoEvents(db, context, ids)).toBe(2);
    expect(dueOf('t1')).toBe('2027-01-01');
    expect(dueOf('t2')).toBe('2026-12-30');
    expect(history()).toHaveLength(0);
  });

  it('laisse une action qui n’est plus la dernière de sa plante', () => {
    const { db, context, dueOf, history } = setup();
    const [first] = recordActions(db, context, ['t1', 't2'], { type: 'watered' }, '2027-01-01');
    recordAction(db, context, 't1', { type: 'checked', delayDays: 3 }, '2027-01-01');
    const second = history().find((event) => event.taskId === 't2')?.id ?? '';

    expect(undoEvents(db, context, [first, second])).toBe(1);
    expect(dueOf('t1')).toBe('2027-01-04');
    expect(dueOf('t2')).toBe('2026-12-30');
  });

  it('ignore un événement déjà annulé', () => {
    const { db, context } = setup();
    const id = recordAction(db, context, 't1', { type: 'watered' }, '2027-01-01');
    expect(undoEvents(db, context, [id])).toBe(1);
    expect(undoEvents(db, context, [id])).toBe(0);
  });
});

it('remplace une action par une autre, l’échéance repartant de celle d’avant', () => {
  const { db, context, nextDue, history } = setup();
  const checked = recordAction(db, context, 't1', { type: 'checked', delayDays: 3 }, '2027-01-01');
  replaceAction(db, context, checked, 't1', { type: 'watered' }, '2027-01-01');
  expect(nextDue()).toBe('2027-01-15');
  expect(history().map((event) => [event.type, event.previousDue])).toEqual([
    ['watered', '2027-01-01'],
  ]);
});

it('liste l’historique d’une plante, le plus récent en tête', () => {
  const { db, context } = setup();
  recordAction(db, context, 't1', { type: 'checked', delayDays: 3 }, '2027-01-01');
  recordAction(db, context, 't2', { type: 'watered' }, '2027-01-01');
  recordAction(db, context, 't1', { type: 'watered' }, '2027-01-04');
  expect(listHistory(db, 'p1').map(({ type, day }) => ({ type, day }))).toEqual([
    { type: 'watered', day: '2027-01-04' },
    { type: 'checked', day: '2027-01-01' },
  ]);
});
