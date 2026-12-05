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
