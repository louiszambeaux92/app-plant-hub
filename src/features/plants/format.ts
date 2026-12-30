import type { ActionType } from '@/domain/care';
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
  if (days === 0) return 'À vérifier aujourd’hui';
  return `À vérifier depuis ${plural(-days, 'jour')}`;
}

const months = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

/** « Aujourd’hui », « Hier », « Il y a 3 jours » pendant une semaine, puis « 7 déc. » ou « 7 déc. 2026 ». */
export function formatDay(day: Day, today: Day): string {
  const days = daysBetween(day, today);
  if (days === 0) return 'Aujourd’hui';
  if (days === 1) return 'Hier';
  if (days > 1 && days < 7) return `Il y a ${days} jours`;
  const [year, month, date] = day.split('-').map(Number);
  const short = `${date} ${months[month - 1]}`;
  return day.slice(0, 4) === today.slice(0, 4) ? short : `${short} ${year}`;
}

const actionLabels: Record<ActionType, string> = {
  watered: 'Arrosée',
  checked: 'Vérifiée, pas arrosée',
  postponed: 'Reportée',
  fertilized: 'Engrais donné',
  treated: 'Traitement fait',
};

/** Libellé d'une action dans l'historique ; un soin nomme son nuisible. */
export function formatAction(type: ActionType, pest: string | null = null): string {
  if (pest === null) return actionLabels[type];
  return `${type === 'postponed' ? 'Soin reporté' : actionLabels[type]} : ${pest}`;
}
