/** Nuisibles proposés ; « autre » se saisit librement. Le nom est enregistré tel quel. */
export const presetPests = [
  'cochenilles',
  'thrips',
  'acariens',
  'pucerons',
  'mouches du terreau',
] as const;

/** Rythmes de contrôle proposés, en jours. */
export const presetControlIntervals = [3, 7, 14] as const;
export const defaultControlInterval = 7;

/** « Plus tard » renvoie le contrôle à demain. */
export const careDelayDays = 1;

export function formatPest(pest: string): string {
  if (pest === 'acariens') return 'Acariens (araignées rouges)';
  return pest.charAt(0).toUpperCase() + pest.slice(1);
}
