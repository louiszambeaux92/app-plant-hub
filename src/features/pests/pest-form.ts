import type { InfestationReport } from '@/db/infestation-repository';
import { defaultControlInterval, presetControlIntervals } from '@/domain/pests';
import { intervalDaysOf, type IntervalChoice } from '@/features/plants/day-choices';

export interface PestFormValues {
  /** Nuisible proposé, 'other' pour un nom libre, null tant que rien n'est choisi. */
  pest: string | null;
  custom: string;
  interval: IntervalChoice;
}

export const emptyPestForm: PestFormValues = {
  pest: null,
  custom: '',
  interval: { kind: 'preset', days: defaultControlInterval },
};

export function controlChoiceOf(days: number): IntervalChoice {
  return (presetControlIntervals as readonly number[]).includes(days)
    ? { kind: 'preset', days }
    : { kind: 'custom', text: String(days) };
}

/** Le signalement saisi ; undefined tant qu'il est incomplet ou invalide. */
export function readPestForm(values: PestFormValues): InfestationReport | undefined {
  const pest = values.pest === 'other' ? values.custom.trim() : values.pest;
  const intervalDays = intervalDaysOf(values.interval);
  return pest && intervalDays != null ? { pest, intervalDays } : undefined;
}
