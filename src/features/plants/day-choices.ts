/** Saisies de durées, communes à l’arrosage et à l’engrais. */

export const maxIntervalDays = 365;

/** Rythme tel qu'il est saisi : une durée proposée, une autre durée tapée, ou aucun rappel. */
export type IntervalChoice =
  { kind: 'preset'; days: number } | { kind: 'custom'; text: string } | { kind: 'none' };

/** Dernier arrosage tel qu'il est saisi : aujourd'hui, il y a quelques jours, ou inconnu. */
export type LastWateredChoice =
  { kind: 'today' } | { kind: 'daysAgo'; text: string } | { kind: 'unknown' };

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
