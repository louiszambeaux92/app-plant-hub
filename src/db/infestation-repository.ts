import { and, desc, eq, isNull } from 'drizzle-orm';

import { assertPositiveDays, dueAfterIntervalChange } from '../domain/care';
import type { Day } from '../domain/dates';
import { requireName } from '../domain/text';
import { events, infestations, tasks } from './schema';
import type { Context, Database } from './types';

export interface InfestationReport {
  pest: string;
  /** Rythme de contrôle, en jours. */
  intervalDays: number;
}

export interface Infestation {
  id: string;
  pest: string;
  startedOn: Day;
  closedOn: Day | null;
  /** Dernière écriture : le signalement, puis la clôture. */
  updatedAt: string;
}

/** Infestations d'une plante, la plus récente en tête. */
export function listInfestations(db: Database, plantId: string): Infestation[] {
  return db
    .select({
      id: infestations.id,
      pest: infestations.pest,
      startedOn: infestations.startedOn,
      closedOn: infestations.closedOn,
      updatedAt: infestations.updatedAt,
    })
    .from(infestations)
    .where(eq(infestations.plantId, plantId))
    .orderBy(desc(infestations.startedOn), desc(infestations.updatedAt))
    .all();
}

const openOf = (plantId: string) =>
  and(eq(infestations.plantId, plantId), isNull(infestations.closedOn));

const treatmentOf = (plantId: string) =>
  and(eq(tasks.plantId, plantId), eq(tasks.kind, 'treatment'));

/**
 * Signale un nuisible : la plante est à traiter le jour même. Renvoie false si une infestation est
 * déjà ouverte, qui est alors laissée telle quelle.
 */
export function openInfestation(
  db: Database,
  context: Context,
  plantId: string,
  { pest, intervalDays }: InfestationReport,
  today: Day,
): boolean {
  const name = requireName(pest);
  assertPositiveDays(intervalDays);
  return db.transaction((tx) => {
    if (tx.select().from(infestations).where(openOf(plantId)).get()) return false;
    const updatedAt = context.now().toISOString();
    tx.insert(infestations)
      .values({ id: context.newId(), plantId, pest: name, startedOn: today, updatedAt })
      .run();
    const schedule = { intervalDays, nextDue: today, active: true, updatedAt };
    if (tx.select().from(tasks).where(treatmentOf(plantId)).get()) {
      tx.update(tasks).set(schedule).where(treatmentOf(plantId)).run();
    } else {
      tx.insert(tasks)
        .values({ id: context.newId(), plantId, kind: 'treatment', ...schedule })
        .run();
    }
    return true;
  });
}

/** Change le rythme de contrôle : l'échéance repart du dernier traitement, s'il y en a un. */
export function setControlInterval(
  db: Database,
  context: Context,
  plantId: string,
  intervalDays: number,
): void {
  assertPositiveDays(intervalDays);
  db.transaction((tx) => {
    const open = tx.select().from(infestations).where(openOf(plantId)).get();
    if (!open) return;
    const last = tx
      .select({ day: events.day })
      .from(events)
      .where(and(eq(events.infestationId, open.id), eq(events.type, 'treated')))
      .orderBy(desc(events.day))
      .limit(1)
      .get();
    tx.update(tasks)
      .set({
        intervalDays,
        // Sans traitement, le contrôle reste prévu à sa date.
        ...(last && { nextDue: dueAfterIntervalChange(intervalDays, last.day, last.day) }),
        updatedAt: context.now().toISOString(),
      })
      .where(treatmentOf(plantId))
      .run();
  });
}

/** « C'est réglé » : date l'infestation et arrête le rappel. L'historique reste. */
export function closeInfestation(
  db: Database,
  context: Context,
  plantId: string,
  today: Day,
): void {
  db.transaction((tx) => {
    const updatedAt = context.now().toISOString();
    tx.update(infestations).set({ closedOn: today, updatedAt }).where(openOf(plantId)).run();
    tx.update(tasks)
      .set({ nextDue: null, active: false, updatedAt })
      .where(treatmentOf(plantId))
      .run();
  });
}
