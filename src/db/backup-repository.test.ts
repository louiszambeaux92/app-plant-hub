import { is } from 'drizzle-orm';
import { SQLiteTable } from 'drizzle-orm/sqlite-core';

import { parseBackup } from '../domain/backup';
import { readBackup, replaceCollection } from './backup-repository';
import { listHistory, recordAction, undoLastAction } from './care-repository';
import { createPlant, getPlant } from './plant-repository';
import { createRoom } from './room-repository';
import * as schema from './schema';
import { createTestDatabase } from './test-database';

const today = '2027-01-01';

function collection() {
  const { db, context } = createTestDatabase();
  const roomId = createRoom(db, context, 'Salon');
  const plant = { name: 'Monstera', roomId, intervalDays: 14, lastWateredDaysAgo: 2 };
  const plantId = createPlant(db, context, { ...plant, photoPath: 'photos/a.jpg' }, today);
  const taskId = getPlant(db, plantId)!.wateringTaskId!;
  // Même milliseconde que l'ajout : seul l'ordre d'enregistrement les départage.
  recordAction(db, context, taskId, { type: 'checked', delayDays: 3 }, today);
  return { db, context, plantId, taskId };
}

it('restitue la collection à l’identique après un export puis un import', () => {
  const source = collection();
  const data = parseBackup(JSON.stringify(readBackup(source.db, source.context)));

  const target = createTestDatabase();
  replaceCollection(target.db, data);

  expect(readBackup(target.db, target.context)).toEqual(data);
  expect(listHistory(target.db, source.plantId)).toEqual(listHistory(source.db, source.plantId));
  undoLastAction(target.db, target.context, source.taskId);
  expect(listHistory(target.db, source.plantId).map((entry) => entry.type)).toEqual(['watered']);
});

it('remplace l’ancienne collection et renvoie ses photos à supprimer', () => {
  const { db, context } = collection();
  const empty = createTestDatabase();

  expect(replaceCollection(db, readBackup(empty.db, empty.context))).toEqual(['photos/a.jpg']);
  expect(readBackup(db, context)).toMatchObject({ rooms: [], plants: [], tasks: [], events: [] });
});

it('ne change rien si une ligne est refusée par la base', () => {
  const { db, context } = collection();
  const before = readBackup(db, context);
  const broken = { ...before, tasks: [{ ...before.tasks[0], plantId: 'absente' }] };

  expect(() => replaceCollection(db, broken)).toThrow();
  expect(readBackup(db, context)).toEqual(before);
});

// Une table ajoutée au schéma doit entrer dans l'export (et augmenter backupFormat),
// sinon un import la viderait sans la restituer.
it('exporte toutes les tables de la base', () => {
  const { db, context } = createTestDatabase();
  const tables = Object.entries(schema).flatMap(([name, value]) =>
    is(value, SQLiteTable) ? [name] : [],
  );
  const exported = Object.keys(readBackup(db, context)).filter(
    (key) => key !== 'format' && key !== 'exportedAt',
  );
  expect(exported.sort()).toEqual(tables.sort());
});
