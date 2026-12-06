import { daysBetween, type Day } from '@/domain/dates';

const labels = {
  checked: { done: 'Vue', never: 'Jamais vue' },
  watered: { done: 'Arrosée', never: 'Jamais arrosée' },
} as const;

/** « Vue il y a 3 j », « Arrosée hier », « Jamais vue »… */
export function formatLast(kind: keyof typeof labels, day: Day | null, today: Day): string {
  const label = labels[kind];
  if (day === null) return label.never;
  const days = daysBetween(day, today);
  if (days <= 0) return `${label.done} aujourd’hui`;
  if (days === 1) return `${label.done} hier`;
  return `${label.done} il y a ${days} j`;
}

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

/** « Vérifier tous les 14 jours » ou « Aucun rappel ». */
export function formatInterval(intervalDays: number | null): string {
  if (intervalDays === null) return 'Aucun rappel';
  return intervalDays === 1 ? 'Vérifier tous les jours' : `Vérifier tous les ${intervalDays} jours`;
}

/** Prochain rappel, sans culpabiliser en cas de retard. */
export function formatNextDue(nextDue: Day | null, today: Day): string {
  if (nextDue === null) return 'Pas de rappel prévu';
  const days = daysBetween(today, nextDue);
  if (days > 1) return `Prochain rappel dans ${plural(days, 'jour')}`;
  if (days === 1) return 'Prochain rappel demain';
  if (days === 0) return 'À voir aujourd’hui';
  return `À voir depuis ${plural(-days, 'jour')}`;
}
