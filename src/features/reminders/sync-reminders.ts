import { selectPlantSummaries } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import type { Database } from '@/db/types';
import { toDay } from '@/domain/dates';
import { planReminders } from '@/domain/reminders';

import { cancelReminders, notificationsAllowed, replaceReminders } from './notifications';
import { readReminderSettings } from './reminder-settings';

async function run(db: Database, now: Date): Promise<void> {
  const settings = readReminderSettings();
  if (!settings.enabled || !(await notificationsAllowed())) {
    await cancelReminders();
    return;
  }
  const planned = planReminders(
    selectPlantSummaries(db).all(),
    listRooms(db),
    toDay(now),
    now.getHours() * 60 + now.getMinutes(),
    settings,
  );
  await replaceReminders(planned);
}

// Une synchronisation à la fois : deux qui s'entrelaceraient planifieraient chaque rappel en double.
let queue: Promise<void> = Promise.resolve();

/**
 * Recalcule les notifications d'après les plantes et les réglages : annule tout, puis planifie
 * les 14 prochains jours. À appeler à l'ouverture, après chaque changement et après un réglage.
 */
export function syncReminders(db: Database, now: Date = new Date()): Promise<void> {
  const next = queue.catch(() => undefined).then(() => run(db, now));
  queue = next;
  return next;
}
