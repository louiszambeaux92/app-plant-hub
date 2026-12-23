import type { FertilizerSettings } from '@/db/fertilizer-repository';
import { defaultFertilizerInterval, presetFertilizerIntervals } from '@/domain/fertilizer';
import {
  intervalDaysOf,
  lastWateredDaysAgoOf,
  maxIntervalDays,
  type IntervalChoice,
  type LastWateredChoice,
} from '@/features/plants/day-choices';

export interface FertilizerFormValues {
  interval: IntervalChoice;
  lastFed: LastWateredChoice;
}

export type FertilizerFormErrors = Partial<Record<'interval' | 'lastFed', string>>;

export const emptyFertilizerForm: FertilizerFormValues = {
  interval: { kind: 'preset', days: defaultFertilizerInterval },
  lastFed: { kind: 'unknown' },
};

export function fertilizerChoiceOf(days: number): IntervalChoice {
  return (presetFertilizerIntervals as readonly number[]).includes(days)
    ? { kind: 'preset', days }
    : { kind: 'custom', text: String(days) };
}

/** Vérifie la saisie et renvoie le réglage de l'engrais, ou les erreurs à afficher. */
export function readFertilizerForm(
  values: FertilizerFormValues,
):
  | { settings: FertilizerSettings; errors?: undefined }
  | { settings?: undefined; errors: FertilizerFormErrors } {
  const intervalDays = intervalDaysOf(values.interval);
  const lastFedDaysAgo = lastWateredDaysAgoOf(values.lastFed);
  const errors: FertilizerFormErrors = {};
  const invalid = `Indiquez un nombre de jours entre 1 et ${maxIntervalDays}.`;
  if (intervalDays == null) errors.interval = invalid;
  if (lastFedDaysAgo === undefined) errors.lastFed = invalid;
  if (intervalDays == null || lastFedDaysAgo === undefined) return { errors };
  return { settings: { intervalDays, lastFedDaysAgo } };
}
