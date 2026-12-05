/**
 * @jest-environment node
 */
import BetterSqlite3 from 'better-sqlite3';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import { recordAction, undoLastAction } from './care-repository';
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

  const nextDue = () =>
    db.select().from(schema.tasks).where(eq(schema.tasks.id, 't1')).get()?.nextDue;
  const history = () => db.select().from(schema.events).all();
  return { db, context, nextDue, history };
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
