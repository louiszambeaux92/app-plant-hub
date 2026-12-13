import { addDays, type Day } from './dates';

export type TaskKind = 'watering' | 'fertilizing' | 'treatment';

export type Action =
  | { type: 'watered' }
  | { type: 'checked'; delayDays: number }
  | { type: 'postponed'; delayDays: number }
  | { type: 'fertilized' }
  | { type: 'treated' };

export type ActionType = Action['type'];

export interface Schedule {
  kind: TaskKind;
  /** null : aucun rappel. */
  intervalDays: number | null;
  nextDue: Day | null;
}

const allowed: Record<TaskKind, readonly ActionType[]> = {
  watering: ['watered', 'checked', 'postponed'],
  fertilizing: ['fertilized', 'postponed'],
  treatment: ['treated', 'postponed'],
};

export function assertPositiveDays(days: number): void {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError(`Nombre de jours invalide : ${days}`);
  }
}

/** Échéance qui suit une action. Elle part toujours du jour de la dernière décision. */
export function nextDueAfter(schedule: Schedule, action: Action, today: Day): Day | null {
  if (!allowed[schedule.kind].includes(action.type)) {
    throw new Error(`Action « ${action.type} » impossible pour une tâche « ${schedule.kind} »`);
  }
  if (action.type === 'checked' || action.type === 'postponed') {
    assertPositiveDays(action.delayDays);
    return addDays(today, action.delayDays);
  }
  return schedule.intervalDays === null ? null : addDays(today, schedule.intervalDays);
}

/** Répartit les premiers rappels de plusieurs plantes sur la durée du rythme, à partir de demain. */
export function spreadFirstDueDates(count: number, intervalDays: number, today: Day): Day[] {
  assertPositiveDays(intervalDays);
  return Array.from({ length: count }, (_, index) =>
    addDays(today, 1 + Math.floor((index * intervalDays) / count)),
  );
}

/**
 * Première échéance d'une plante ajoutée seule, d'après son dernier arrosage (null : inconnu).
 * Déjà passée ou inconnue : la plante est à voir aujourd'hui.
 */
export function firstDue(
  intervalDays: number | null,
  lastWateredOn: Day | null,
  today: Day,
): Day | null {
  if (intervalDays === null) return null;
  assertPositiveDays(intervalDays);
  if (lastWateredOn === null) return today;
  const due = addDays(lastWateredOn, intervalDays);
  return due < today ? today : due;
}

/** Échéance après un changement de rythme : elle repart de la dernière action, sinon d'aujourd'hui. */
export function dueAfterIntervalChange(
  intervalDays: number | null,
  lastActionDay: Day | null,
  today: Day,
): Day | null {
  if (intervalDays === null) return null;
  assertPositiveDays(intervalDays);
  return addDays(lastActionDay ?? today, intervalDays);
}
