import type { Action } from '@/domain/care';

/** Ce qu'on a noté pour une plante pendant la tournée. */
export type MarkKind = 'watered' | 'fertilized' | 'checked';

export interface Mark {
  kind: MarkKind;
  /** Événements enregistrés, pour les annuler d'un second appui. */
  eventIds: string[];
}

/** Ce qu'on a noté pour le soin d'une plante, à part de son arrosage. */
export interface CareMark {
  kind: 'treated' | 'postponed';
  eventIds: string[];
}

/** Pièce et plantes à voir au début de la tournée : elles restent affichées une fois notées. */
export interface RoundGroup {
  roomId: string | null;
  plantIds: string[];
  /** Celles dont l'arrosage est à noter. */
  waterIds: string[];
  /** Celles dont le soin est à noter. */
  careIds: string[];
}

/** Vrai si tout ce qui est prévu pour la plante est noté. */
export function isNoted(
  plantId: string,
  { waterIds, careIds }: Pick<RoundGroup, 'waterIds' | 'careIds'>,
  marks: ReadonlyMap<string, Mark>,
  careMarks: ReadonlyMap<string, CareMark>,
): boolean {
  return (
    (!waterIds.includes(plantId) || marks.has(plantId)) &&
    (!careIds.includes(plantId) || careMarks.has(plantId))
  );
}

/** « Pas besoin » pendant la tournée : à revoir dans 3 jours. Autre délai : écran de vérification. */
export const ROUND_CHECK_DELAY = 3;

export function actionOf(kind: Exclude<MarkKind, 'fertilized'>): Action {
  return kind === 'watered'
    ? { type: 'watered' }
    : { type: 'checked', delayDays: ROUND_CHECK_DELAY };
}

/** « 5 arrosées, 2 vérifiées, 1 traitement fait » ; les compteurs à zéro sont omis. */
export function formatRoundSummary(
  marks: Iterable<Mark>,
  unseen: number,
  careMarks: Iterable<CareMark> = [],
): string {
  let treated = 0;
  let careLater = 0;
  for (const mark of careMarks) {
    if (mark.kind === 'treated') treated += 1;
    else careLater += 1;
  }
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
    treated > 0 && `${treated} traitement${s(treated)} fait${s(treated)}`,
    careLater > 0 && `${careLater} soin${s(careLater)} à demain`,
    unseen > 0 && `${unseen} pas vue${s(unseen)}`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Aucune plante notée';
}

/** « 3 sur 5 notées » ; « 1 sur 1 notée » pour une pièce d'une seule plante. */
export function formatRoomProgress(done: number, total: number): string {
  return `${done} sur ${total} ${total > 1 ? 'notées' : 'notée'}`;
}
