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

/**
 * Android 13 n'affiche l'invite de permission qu'une fois un canal créé. Renvoie faux si le canal
 * n'a pas pu l'être : les notifications partent alors sur le canal par défaut d'Expo, sans bloquer.
 */
async function ensureChannel(): Promise<boolean> {
  const name = 'Rappels des plantes';
  try {
    await Notifications.setNotificationChannelAsync(channelId, {
      name,
      importance: AndroidImportance.DEFAULT,
    });
    return true;
  } catch {
    // Un échec natif (observé dans Expo Go) : on réessaie avec les seuls réglages obligatoires.
    try {
      // Sans importance : le natif prend alors l'importance par défaut ; le type l'exige à tort.
      await Notifications.setNotificationChannelAsync(channelId, {
        name,
      } as Notifications.NotificationChannelInput);
      return true;
    } catch {
      return false;
    }
  }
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
  const channel = (await ensureChannel()) ? { channelId } : {};
  for (const reminder of reminders) {
    await Notifications.scheduleNotificationAsync({
      content: { title: reminder.title, body: reminder.body, data: { kind: reminder.kind } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at(reminder.day, reminder.hour, reminder.minute),
        ...channel,
      },
    });
  }
}
