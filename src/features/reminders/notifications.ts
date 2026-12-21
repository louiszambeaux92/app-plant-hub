import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import type { Day } from '@/domain/dates';
import type { PlannedReminder } from '@/domain/reminders';

const channelId = 'reminders';

// Une notification reçue pendant que l'application est ouverte s'affiche aussi, sans son.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Android 13 n'affiche l'invite de permission qu'une fois un canal créé. */
async function ensureChannel(): Promise<void> {
  await Notifications.setNotificationChannelAsync(channelId, {
    name: 'Rappels des plantes',
    importance: AndroidImportance.DEFAULT,
  });
}

export async function notificationsAllowed(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Demande la permission si besoin ; renvoie vrai si les notifications sont autorisées. */
export async function requestNotificationsPermission(): Promise<boolean> {
  await ensureChannel();
  if (await notificationsAllowed()) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Date locale d'un jour AAAA-MM-JJ à une heure donnée. */
function at(day: Day, hour: number, minute: number): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, hour, minute);
}

/** Annule tout ce qui est planifié. */
export async function cancelReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/** Remplace toutes les notifications planifiées par celles-ci. */
export async function replaceReminders(reminders: PlannedReminder[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await ensureChannel();
  for (const reminder of reminders) {
    await Notifications.scheduleNotificationAsync({
      content: { title: reminder.title, body: reminder.body, data: { kind: reminder.kind } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at(reminder.day, reminder.hour, reminder.minute),
        channelId,
      },
    });
  }
}
