import { File, Paths } from 'expo-file-system';

import { defaultReminderTime, type ReminderTime } from '@/domain/reminders';

export interface ReminderSettings extends ReminderTime {
  enabled: boolean;
}

export const defaultReminderSettings: ReminderSettings = { enabled: false, ...defaultReminderTime };

// Un fichier plutôt qu'une table : le réglage concerne ce téléphone et ne s'exporte pas.
const file = () => new File(Paths.document, 'reminders.json');

/** Réglages enregistrés ; les valeurs par défaut si le fichier manque ou est abîmé. */
export function readReminderSettings(): ReminderSettings {
  const saved = file();
  if (!saved.exists) return defaultReminderSettings;
  try {
    const value: unknown = JSON.parse(saved.textSync());
    if (typeof value !== 'object' || value === null) return defaultReminderSettings;
    const { enabled, hour, minute } = value as Record<string, unknown>;
    if (
      typeof enabled !== 'boolean' ||
      !Number.isInteger(hour) ||
      !Number.isInteger(minute) ||
      (hour as number) < 0 ||
      (hour as number) > 23 ||
      (minute as number) < 0 ||
      (minute as number) > 59
    ) {
      return defaultReminderSettings;
    }
    return { enabled, hour: hour as number, minute: minute as number };
  } catch {
    return defaultReminderSettings;
  }
}

export function saveReminderSettings(settings: ReminderSettings): void {
  file().write(JSON.stringify(settings));
}
