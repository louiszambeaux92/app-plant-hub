import type { NewPlant } from '@/db/plant-repository';
import type { FirstCheck } from '@/domain/care';

export const presetIntervals = [7, 14, 21] as const;
export const maxIntervalDays = 365;

/** Rythme tel qu'il est saisi : une durée proposée, une autre durée tapée, ou aucun rappel. */
export type IntervalChoice =
  { kind: 'preset'; days: number } | { kind: 'custom'; text: string } | { kind: 'none' };

export interface PlantFormValues {
  name: string;
  roomId: string | null;
  interval: IntervalChoice;
  firstCheck: FirstCheck;
}

export type PlantFormErrors = Partial<Record<'name' | 'interval', string>>;

export const emptyPlantForm: PlantFormValues = {
  name: '',
  roomId: null,
  interval: { kind: 'preset', days: 14 },
  firstCheck: 'seen',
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
  if (errors.name || intervalDays === undefined) return { errors };
  return {
    plant: { name, roomId: values.roomId, intervalDays, firstCheck: values.firstCheck },
  };
}
