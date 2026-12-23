import { and, eq, sql } from 'drizzle-orm';

import { assertPositiveDays, type TaskKind } from '../domain/care';
import { addDays, type Day } from '../domain/dates';
import { recordAction } from './care-repository';
import { events, tasks } from './schema';
import type { Context, Database } from './types';

export interface FertilizerSettings {
  intervalDays: number;
  /** Dernier apport, en jours avant aujourd'hui ; null : garder ce que dit l'historique. */
  lastFedDaysAgo: number | null;
}

function findTask(db: Database, plantId: string, kind: TaskKind) {
  return db
    .select()
    .from(tasks)
    .where(and(eq(tasks.plantId, plantId), eq(tasks.kind, kind)))
    .get();
}

/** Tâche d'engrais de la plante, créée sans rythme au premier besoin. */
function fertilizerTask(db: Database, context: Context, plantId: string) {
  const existing = findTask(db, plantId, 'fertilizing');
  if (existing) return existing;
  db.insert(tasks)
    .values({
      id: context.newId(),
      plantId,
      kind: 'fertilizing',
      intervalDays: null,
      nextDue: null,
      updatedAt: context.now().toISOString(),
    })
    .run();
  return findTask(db, plantId, 'fertilizing')!;
}

function lastDay(db: Database, taskId: string, type: 'watered' | 'fertilized'): Day | null {
  const row = db
    .select({ day: sql<Day | null>`max(${events.day})` })
    .from(events)
    .where(and(eq(events.taskId, taskId), eq(events.type, type)))
    .get();
  return row?.day ?? null;
}

/**
 * Active le suivi de l'engrais ou change son rythme (un suivi suspendu reprend).
 * Un dernier apport indiqué est enregistré comme une action, à sa date.
 */
export function setFertilizer(
  db: Database,
  context: Context,
  plantId: string,
  { intervalDays, lastFedDaysAgo }: FertilizerSettings,
  today: Day,
): void {
  assertPositiveDays(intervalDays);
  if (lastFedDaysAgo !== null && (!Number.isInteger(lastFedDaysAgo) || lastFedDaysAgo < 0)) {
    throw new RangeError(`Dernier apport invalide : ${lastFedDaysAgo}`);
  }
  db.transaction((tx) => {
    const task = fertilizerTask(tx, context, plantId);
    const timestamp = context.now().toISOString();
    const known = lastDay(tx, task.id, 'fertilized');
    const given = lastFedDaysAgo === null ? null : addDays(today, -lastFedDaysAgo);
    if (given !== null && given !== known) {
      tx.insert(events)
        .values({
          id: context.newId(),
          plantId,
          taskId: task.id,
          type: 'fertilized',
          day: given,
          // Échéance sans cet apport, restaurée s'il est annulé.
          previousDue: known === null ? null : addDays(known, intervalDays),
          createdAt: timestamp,
        })
        .run();
    }
    const last = given !== null && (known === null || given > known) ? given : known;
    tx.update(tasks)
      .set({
        intervalDays,
        active: true,
        nextDue: last === null ? null : addDays(last, intervalDays),
        updatedAt: timestamp,
      })
      .where(eq(tasks.id, task.id))
      .run();
  });
}

/** Suspend ou reprend le suivi ; le rythme et l'historique restent. */
export function setFertilizerActive(
  db: Database,
  context: Context,
  plantId: string,
  active: boolean,
): void {
  db.update(tasks)
    .set({ active, updatedAt: context.now().toISOString() })
    .where(and(eq(tasks.plantId, plantId), eq(tasks.kind, 'fertilizing')))
    .run();
}

export interface Feeding {
  /** Événements créés, pour l'annulation. */
  eventIds: string[];
  watered: boolean;
  fed: boolean;
}

/**
 * « Arrosée avec engrais » : les deux d'un seul geste. Ce qui est déjà noté aujourd'hui ne l'est
 * pas une seconde fois. Renvoie ce qui a été noté.
 */
export function recordFertilizedWatering(
  db: Database,
  context: Context,
  plantId: string,
  today: Day,
): Feeding {
  // Même horodatage : c'est lui qui relie les deux actions d'un geste (voir undoGesture).
  const now = context.now();
  const gesture = { ...context, now: () => now };
  return db.transaction((tx) => {
    const eventIds: string[] = [];
    const watering = findTask(tx, plantId, 'watering');
    const watered = watering !== undefined && lastDay(tx, watering.id, 'watered') !== today;
    if (watered) {
      eventIds.push(recordAction(tx, gesture, watering.id, { type: 'watered' }, today));
    }
    const fertilizing = fertilizerTask(tx, gesture, plantId);
    const fed = lastDay(tx, fertilizing.id, 'fertilized') !== today;
    if (fed) {
      eventIds.push(recordAction(tx, gesture, fertilizing.id, { type: 'fertilized' }, today));
    }
    return { eventIds, watered, fed };
  });
}
