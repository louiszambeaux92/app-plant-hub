import type { Day } from './dates';

/** Rythmes d'engrais proposés, en jours. */
export const presetFertilizerIntervals = [15, 30, 60] as const;
export const defaultFertilizerInterval = 30;

export interface FertilizerState {
  /** null : pas de suivi (des apports peuvent quand même être notés). */
  intervalDays: number | null;
  /** false : suivi suspendu. */
  active: boolean;
  /** null : dernier apport inconnu. */
  nextDue: Day | null;
}

/**
 * Vrai si l'engrais est à proposer au prochain arrosage. Il ne rend jamais une plante « à voir » :
 * c'est l'échéance d'arrosage qui le fait.
 */
export function isFertilizerDue(state: FertilizerState, today: Day): boolean {
  if (state.intervalDays === null || !state.active) return false;
  return state.nextDue === null || state.nextDue <= today;
}
