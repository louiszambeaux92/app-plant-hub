import type { Action } from '@/domain/care';

/** Ce qu'on a noté pour une plante pendant la tournée. */
export type MarkKind = 'watered' | 'fertilized' | 'checked';

export interface Mark {
  kind: MarkKind;
  /** Événements enregistrés, pour les annuler d'un second appui. */
  eventIds: string[];
}

/** « Pas besoin » pendant la tournée : à revoir dans 3 jours. Autre délai : écran de vérification. */
export const ROUND_CHECK_DELAY = 3;

export function actionOf(kind: Exclude<MarkKind, 'fertilized'>): Action {
  return kind === 'watered'
    ? { type: 'watered' }
    : { type: 'checked', delayDays: ROUND_CHECK_DELAY };
}

/** « 5 arrosées, 2 vérifiées, 3 pas vues » ; les compteurs à zéro sont omis. */
export function formatRoundSummary(marks: Iterable<Mark>, unseen: number): string {
  let watered = 0;
  let checked = 0;
  let fertilized = 0;
  for (const mark of marks) {
    if (mark.kind === 'checked') checked += 1;
    else watered += 1;
    if (mark.kind === 'fertilized') fertilized += 1;
  }
  const s = (count: number) => (count > 1 ? 's' : '');
  const parts = [
    watered > 0 &&
      `${watered} arrosée${s(watered)}${fertilized > 0 ? ` (dont ${fertilized} avec engrais)` : ''}`,
    checked > 0 && `${checked} vérifiée${s(checked)}`,
    unseen > 0 && `${unseen} pas vue${s(unseen)}`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Aucune plante notée';
}

/** Vrai si chaque plante a reçu une action : « Pièce suivante » et « Terminer » ne se valident qu'alors. */
export function allMarked(plantIds: readonly string[], marks: ReadonlyMap<string, Mark>): boolean {
  return plantIds.every((id) => marks.has(id));
}

/** « 3 sur 5 notées » ; « 1 sur 1 notée » pour une pièce d'une seule plante. */
export function formatRoomProgress(done: number, total: number): string {
  return `${done} sur ${total} ${total > 1 ? 'notées' : 'notée'}`;
}
