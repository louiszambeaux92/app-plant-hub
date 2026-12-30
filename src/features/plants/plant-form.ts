import type { NewPlant } from '@/db/plant-repository';
import {
  readFertilizerForm,
  type FertilizerFormValues,
} from '@/features/fertilizer/fertilizer-form';
import {
  intervalDaysOf,
  lastWateredDaysAgoOf,
  maxIntervalDays,
  type IntervalChoice,
  type LastWateredChoice,
} from './day-choices';

export { intervalDaysOf, lastWateredDaysAgoOf, maxIntervalDays };
export type { IntervalChoice, LastWateredChoice };

export const presetIntervals = [7, 14, 21] as const;

export interface PlantFormValues {
  name: string;
  roomId: string | null;
  /** Espèce du catalogue ou personnelle ; facultative. */
  speciesId: string | null;
  interval: IntervalChoice;
  lastWatered: LastWateredChoice;
  /** Suivi de l'engrais à l'ajout ; null : pas demandé. */
  fertilizer: FertilizerFormValues | null;
}

export type PlantFormErrors = Partial<
  Record<'name' | 'interval' | 'lastWatered' | 'fertilizer', string>
>;

export const emptyPlantForm: PlantFormValues = {
  name: '',
  roomId: null,
  speciesId: null,
  interval: { kind: 'preset', days: 14 },
  lastWatered: { kind: 'today' },
  fertilizer: null,
};

/** Choix à afficher pour un rythme enregistré. */
export function intervalChoiceOf(days: number | null): IntervalChoice {
  if (days === null) return { kind: 'none' };
  return (presetIntervals as readonly number[]).includes(days)
    ? { kind: 'preset', days }
    : { kind: 'custom', text: String(days) };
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
  if (remaining <= 0) return 'La plante sera à vérifier dès aujourd’hui.';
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
  const fertilizer = values.fertilizer ? readFertilizerForm(values.fertilizer) : undefined;
  if (
    errors.name ||
    intervalDays === undefined ||
    lastWateredDaysAgo === undefined ||
    fertilizer?.errors
  ) {
    return { errors: { ...errors, ...(fertilizer?.errors && { fertilizer: 'invalide' }) } };
  }
  return {
    plant: {
      name,
      roomId: values.roomId,
      speciesId: values.speciesId,
      intervalDays,
      lastWateredDaysAgo,
      ...(fertilizer?.settings && { fertilizer: fertilizer.settings }),
    },
  };
}
