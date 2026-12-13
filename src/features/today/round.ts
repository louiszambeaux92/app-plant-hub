import type { Action } from '@/domain/care';

/** Ce qu'on a noté pour une plante pendant la tournée. */
export type MarkKind = 'watered' | 'checked';

export interface Mark {
  kind: MarkKind;
  /** Événement enregistré, pour l'annuler d'un second appui. */
  eventId: string;
}

/** « Pas besoin » pendant la tournée : à revoir dans 3 jours. Autre délai : écran de vérification. */
export const ROUND_CHECK_DELAY = 3;

export function actionOf(kind: MarkKind): Action {
  return kind === 'watered'
    ? { type: 'watered' }
    : { type: 'checked', delayDays: ROUND_CHECK_DELAY };
}

/** « 5 arrosées, 2 vérifiées, 3 pas vues » ; les compteurs à zéro sont omis. */
export function formatRoundSummary(marks: Iterable<Mark>, unseen: number): string {
  let watered = 0;
  let checked = 0;
  for (const mark of marks) {
    if (mark.kind === 'watered') watered += 1;
    else checked += 1;
  }
  const s = (count: number) => (count > 1 ? 's' : '');
  const parts = [
    watered > 0 && `${watered} arrosée${s(watered)}`,
    checked > 0 && `${checked} vérifiée${s(checked)}`,
    unseen > 0 && `${unseen} pas vue${s(unseen)}`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Aucune plante notée';
}
