import { desc, eq, sql } from 'drizzle-orm';

import { nextDueAfter, type Action } from '../domain/care';
import type { Day } from '../domain/dates';
import { events, tasks } from './schema';
import type { Context, Database } from './types';

/** Enregistre l'action et replanifie la tâche, en une seule transaction. */
export function recordAction(
  db: Database,
  context: Context,
  taskId: string,
  action: Action,
  today: Day,
): string {
  return db.transaction((tx) => {
    const task = tx.select().from(tasks).where(eq(tasks.id, taskId)).get();
    if (!task) throw new Error(`Tâche introuvable : ${taskId}`);

    const nextDue = nextDueAfter(task, action, today);
    const timestamp = context.now().toISOString();
    const eventId = context.newId();

    tx.insert(events)
      .values({
        id: eventId,
        plantId: task.plantId,
        taskId,
        type: action.type,
        day: today,
        previousDue: task.nextDue,
        createdAt: timestamp,
      })
      .run();
    tx.update(tasks).set({ nextDue, updatedAt: timestamp }).where(eq(tasks.id, taskId)).run();
    return eventId;
  });
}

/** Annule la dernière action d'une tâche. Renvoie false s'il n'y a rien à annuler. */
export function undoLastAction(db: Database, context: Context, taskId: string): boolean {
  return db.transaction((tx) => {
    const last = tx
      .select()
      .from(events)
      .where(eq(events.taskId, taskId))
      // rowid départage deux actions enregistrées dans la même milliseconde.
      .orderBy(desc(events.createdAt), sql`rowid desc`)
      .limit(1)
      .get();
    if (!last) return false;

    tx.delete(events).where(eq(events.id, last.id)).run();
    tx.update(tasks)
      .set({ nextDue: last.previousDue, updatedAt: context.now().toISOString() })
      .where(eq(tasks.id, taskId))
      .run();
    return true;
  });
}
