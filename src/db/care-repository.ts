import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import { nextDueAfter, type Action, type ActionType } from '../domain/care';
import type { Day } from '../domain/dates';
import { events, infestations, tasks } from './schema';
import type { Context, Database } from './types';

/** Enregistre l'action et replanifie la tâche, en une seule transaction. Renvoie l'événement créé. */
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
    // Un soin se rattache à l'infestation ouverte de la plante.
    let infestationId: string | null = null;
    if (task.kind === 'treatment') {
      const open = tx
        .select({ id: infestations.id })
        .from(infestations)
        .where(and(eq(infestations.plantId, task.plantId), isNull(infestations.closedOn)))
        .get();
      if (!open) throw new Error(`Aucune infestation ouverte : ${task.plantId}`);
      infestationId = open.id;
    }

    tx.insert(events)
      .values({
        id: eventId,
        plantId: task.plantId,
        taskId,
        infestationId,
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

/** Même action sur plusieurs tâches : tout ou rien. Renvoie les événements créés, pour l'annulation. */
export function recordActions(
  db: Database,
  context: Context,
  taskIds: string[],
  action: Action,
  today: Day,
): string[] {
  return db.transaction((tx) =>
    taskIds.map((taskId) => recordAction(tx, context, taskId, action, today)),
  );
}

/** Vrai si au moins un de ces événements est encore enregistré. */
export function hasEvents(db: Database, eventIds: string[]): boolean {
  return (
    db.select({ id: events.id }).from(events).where(inArray(events.id, eventIds)).get() !==
    undefined
  );
}

/** Dernier événement d'une tâche. rowid départage deux actions enregistrées dans la même milliseconde. */
function lastEvent(db: Database, taskId: string) {
  return db
    .select()
    .from(events)
    .where(eq(events.taskId, taskId))
    .orderBy(desc(events.createdAt), sql`rowid desc`)
    .limit(1)
    .get();
}

/** Une infestation clôturée ne se rouvre pas : ses soins ne s'annulent plus. */
function isClosed(db: Database, event: typeof events.$inferSelect): boolean {
  if (event.infestationId === null) return false;
  const infestation = db
    .select({ closedOn: infestations.closedOn })
    .from(infestations)
    .where(eq(infestations.id, event.infestationId))
    .get();
  return infestation !== undefined && infestation.closedOn !== null;
}

/** Efface l'événement et restaure l'échéance d'avant. */
function revert(db: Database, context: Context, event: typeof events.$inferSelect): void {
  db.delete(events).where(eq(events.id, event.id)).run();
  db.update(tasks)
    .set({ nextDue: event.previousDue, updatedAt: context.now().toISOString() })
    .where(eq(tasks.id, event.taskId))
    .run();
}

/** Annule la dernière action d'une tâche. Renvoie false s'il n'y a rien à annuler. */
export function undoLastAction(db: Database, context: Context, taskId: string): boolean {
  return db.transaction((tx) => {
    const last = lastEvent(tx, taskId);
    if (!last || isClosed(tx, last)) return false;
    revert(tx, context, last);
    return true;
  });
}

/**
 * Annule ces événements précis, en une transaction. Un événement qui n'est plus le dernier de sa
 * tâche (une autre action a suivi) ou qui n'existe plus est laissé tel quel.
 * Renvoie le nombre d'actions annulées.
 */
export function undoEvents(db: Database, context: Context, eventIds: string[]): number {
  return db.transaction((tx) => {
    let undone = 0;
    for (const eventId of eventIds) {
      const event = tx.select().from(events).where(eq(events.id, eventId)).get();
      if (!event || lastEvent(tx, event.taskId)?.id !== eventId || isClosed(tx, event)) continue;
      revert(tx, context, event);
      undone += 1;
    }
    return undone;
  });
}

/** L'action et celles notées du même geste (arrosage avec engrais). */
export function listGesture(db: Database, eventId: string): HistoryEntry[] {
  const event = db.select().from(events).where(eq(events.id, eventId)).get();
  if (!event) return [];
  return selectHistory(db)
    .where(
      and(
        eq(events.plantId, event.plantId),
        eq(events.createdAt, event.createdAt),
        eq(events.day, event.day),
      ),
    )
    .orderBy(sql`${events}.rowid`)
    .all();
}

/**
 * Annule une action et celles notées du même geste.
 * Renvoie le nombre d'actions annulées.
 */
export function undoGesture(db: Database, context: Context, eventId: string): number {
  return db.transaction((tx) => {
    const eventIds = listGesture(tx, eventId).map((entry) => entry.id);
    return undoEvents(tx, context, eventIds);
  });
}

/**
 * Remplace une action par une autre sur la même tâche, en une transaction : l'ancienne est
 * annulée (si elle est encore la dernière), puis la nouvelle enregistrée. Renvoie le nouvel événement.
 */
export function replaceAction(
  db: Database,
  context: Context,
  previousEventId: string,
  taskId: string,
  action: Action,
  today: Day,
): string {
  return db.transaction((tx) => {
    undoEvents(tx, context, [previousEventId]);
    return recordAction(tx, context, taskId, action, today);
  });
}

export interface HistoryEntry {
  id: string;
  taskId: string;
  type: ActionType;
  day: Day;
  createdAt: string;
  /** Renseignés pour un soin seulement. */
  infestationId: string | null;
  pest: string | null;
  /** Jour de clôture de l'infestation ; non null : le soin ne s'annule plus. */
  closedOn: Day | null;
}

function selectHistory(db: Database) {
  return db
    .select({
      id: events.id,
      taskId: events.taskId,
      type: events.type,
      day: events.day,
      createdAt: events.createdAt,
      infestationId: events.infestationId,
      pest: infestations.pest,
      closedOn: infestations.closedOn,
    })
    .from(events)
    .leftJoin(infestations, eq(infestations.id, events.infestationId));
}

/** Actions d'une plante, la plus récente en tête. */
export function listHistory(db: Database, plantId: string): HistoryEntry[] {
  return selectHistory(db)
    .where(eq(events.plantId, plantId))
    .orderBy(desc(events.createdAt), sql`${events}.rowid desc`)
    .all();
}
