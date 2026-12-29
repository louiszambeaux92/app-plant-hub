import type { Action } from '@/domain/care';

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

/** Après « Arrosée avec engrais » : dit ce qui a été noté, l'un des deux pouvant déjà l'être. */
export function fertilizedMessage(
  plantName: string,
  { watered, fed }: { watered: boolean; fed: boolean },
): string {
  if (watered && fed) return `${plantName} arrosée avec engrais`;
  return watered ? `${plantName} arrosée` : `Engrais noté pour ${plantName}`;
}

/** « Plus tard » sur le soin : ce n'est pas l'arrosage qui est reporté. */
export const careLaterMessage = (plantName: string) => `Soin de ${plantName} reporté à demain`;

/** Message du bandeau d'annulation : « Monstera arrosée », « 3 plantes reportées à demain »… */
export function actionMessage(action: Action, plantNames: string[]): string {
  const [first] = plantNames;
  const several = plantNames.length > 1;
  const subject = several ? `${plantNames.length} plantes` : first;
  const s = several ? 's' : '';
  switch (action.type) {
    case 'watered':
      return `${subject} arrosée${s}`;
    case 'checked':
      return `${subject} vérifiée${s}, à revoir ${action.delayDays === 1 ? 'demain' : `dans ${plural(action.delayDays, 'jour')}`}`;
    case 'postponed':
      return `${subject} reportée${s} ${action.delayDays === 1 ? 'à demain' : `de ${plural(action.delayDays, 'jour')}`}`;
    case 'fertilized':
      return `Engrais noté pour ${subject}`;
    case 'treated':
      return `Traitement noté pour ${subject}`;
  }
}
