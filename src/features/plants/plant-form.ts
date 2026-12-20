import type { NewPlant } from '@/db/plant-repository';

export const presetIntervals = [7, 14, 21] as const;
export const maxIntervalDays = 365;

/** Rythme tel qu'il est saisi : une durée proposée, une autre durée tapée, ou aucun rappel. */
export type IntervalChoice =
  { kind: 'preset'; days: number } | { kind: 'custom'; text: string } | { kind: 'none' };

/** Dernier arrosage tel qu'il est saisi : aujourd'hui, il y a quelques jours, ou inconnu. */
export type LastWateredChoice =
  { kind: 'today' } | { kind: 'daysAgo'; text: string } | { kind: 'unknown' };

export interface PlantFormValues {
  name: string;
  roomId: string | null;
  /** Espèce du catalogue ou personnelle ; facultative. */
  speciesId: string | null;
  interval: IntervalChoice;
  lastWatered: LastWateredChoice;
}

export type PlantFormErrors = Partial<Record<'name' | 'interval' | 'lastWatered', string>>;

export const emptyPlantForm: PlantFormValues = {
  name: '',
  roomId: null,
  speciesId: null,
  interval: { kind: 'preset', days: 14 },
  lastWatered: { kind: 'today' },
};

/** Choix à afficher pour un rythme enregistré. */
export function intervalChoiceOf(days: number | null): IntervalChoice {
  if (days === null) return { kind: 'none' };
  return (presetIntervals as readonly number[]).includes(days)
    ? { kind: 'preset', days }
    : { kind: 'custom', text: String(days) };
}

/** Nombre de jours du rythme, null pour aucun rappel, undefined si la saisie est invalide. */
export function intervalDaysOf(choice: IntervalChoice): number | null | undefined {
  if (choice.kind === 'none') return null;
  if (choice.kind === 'preset') return choice.days;
  const text = choice.text.trim();
  if (!/^\d+$/.test(text)) return undefined;
  const days = Number(text);
  return days >= 1 && days <= maxIntervalDays ? days : undefined;
}

/** Jours depuis le dernier arrosage, null s'il est inconnu, undefined si la saisie est invalide. */
export function lastWateredDaysAgoOf(choice: LastWateredChoice): number | null | undefined {
  if (choice.kind === 'unknown') return null;
  if (choice.kind === 'today') return 0;
  const text = choice.text.trim();
  if (!/^\d+$/.test(text)) return undefined;
  const days = Number(text);
  return days >= 1 && days <= maxIntervalDays ? days : undefined;
}

/** Vrai si une durée a été tapée : on peut alors dire qu'elle est invalide (vide, le champ se remplit). */
export function hasTypedText(choice: IntervalChoice | LastWateredChoice): boolean {
  return 'text' in choice && choice.text.trim() !== '';
}

/** Ce que l'ajout va planifier, à afficher sous le choix du dernier arrosage. */
export function firstReminderHint(
  intervalDays: number | null | undefined,
  lastWateredDaysAgo: number | null | undefined,
): string | undefined {
  if (intervalDays == null || lastWateredDaysAgo === undefined) return undefined;
  const remaining = lastWateredDaysAgo === null ? 0 : intervalDays - lastWateredDaysAgo;
  if (remaining <= 0) return 'La plante sera à voir dès aujourd’hui.';
  if (remaining === 1) return 'Premier rappel demain.';
  return `Premier rappel dans ${remaining} jours.`;
}

/** Vérifie la saisie et renvoie la plante à créer, ou les erreurs à afficher. */
export function readPlantForm(
  values: PlantFormValues,
): { plant: NewPlant; errors?: undefined } | { plant?: undefined; errors: PlantFormErrors } {
  const errors: PlantFormErrors = {};
  const name = values.name.trim();
  if (name === '') errors.name = 'Donnez un nom à votre plante.';
  const intervalDays = intervalDaysOf(values.interval);
  if (intervalDays === undefined) {
    errors.interval = `Indiquez un nombre de jours entre 1 et ${maxIntervalDays}.`;
  }
  const lastWateredDaysAgo = lastWateredDaysAgoOf(values.lastWatered);
  if (lastWateredDaysAgo === undefined) {
    errors.lastWatered = `Indiquez un nombre de jours entre 1 et ${maxIntervalDays}.`;
  }
  if (errors.name || intervalDays === undefined || lastWateredDaysAgo === undefined) {
    return { errors };
  }
  return {
    plant: {
      name,
      roomId: values.roomId,
      speciesId: values.speciesId,
      intervalDays,
      lastWateredDaysAgo,
    },
  };
}
