import type { Day } from './dates';
import { compareNames } from './text';

/** Ce dont le tableau de bord a besoin d'une plante. */
export interface DueCandidate {
  name: string;
  roomId: string | null;
  /** null : aucun rappel. */
  nextDue: Day | null;
  /** Prochain contrôle d'une infestation ouverte ; absent ou null : rien à traiter. */
  treatmentNextDue?: Day | null;
}

/** Plantes à voir d'une pièce ; roomId null : sans pièce. */
export interface DueGroup<P extends DueCandidate> {
  roomId: string | null;
  plants: P[];
}

/** Vrai si l'échéance est passée ou tombe aujourd'hui. Les jours AAAA-MM-JJ se comparent comme du texte. */
export function isDue(nextDue: Day | null, today: Day): boolean {
  return nextDue !== null && nextDue <= today;
}

/** Échéance la plus ancienne d'une plante, arrosage et soin confondus ; null : aucune. */
function earliestDue({ nextDue, treatmentNextDue = null }: DueCandidate): Day | null {
  if (nextDue === null) return treatmentNextDue;
  return treatmentNextDue !== null && treatmentNextDue < nextDue ? treatmentNextDue : nextDue;
}

/**
 * Plantes à voir, groupées par pièce dans l'ordre donné, « sans pièce » en dernier.
 * Dans une pièce : l'échéance la plus ancienne en tête, puis par nom. Les pièces vides sont omises.
 */
export function groupDueByRoom<P extends DueCandidate>(
  plants: P[],
  roomOrder: string[],
  today: Day,
): DueGroup<P>[] {
  const known = new Set(roomOrder);
  const byRoom = new Map<string | null, P[]>();
  for (const plant of plants) {
    if (!isDue(earliestDue(plant), today)) continue;
    // Une pièce inconnue (supprimée entre deux lectures) compte comme « sans pièce ».
    const roomId = plant.roomId !== null && known.has(plant.roomId) ? plant.roomId : null;
    byRoom.set(roomId, [...(byRoom.get(roomId) ?? []), plant]);
  }

  // Ici, toutes les échéances sont renseignées.
  const byOldestDue = (a: P, b: P) => {
    const [left, right] = [earliestDue(a) ?? '', earliestDue(b) ?? ''];
    if (left !== right) return left < right ? -1 : 1;
    return compareNames(a.name, b.name);
  };

  return [...roomOrder, null].flatMap((roomId) => {
    const due = byRoom.get(roomId);
    return due ? [{ roomId, plants: due.sort(byOldestDue) }] : [];
  });
}

/** Prochaine échéance à venir après aujourd'hui, pour le tableau vide ; null s'il n'y en a pas. */
export function nextUpcomingDue(plants: DueCandidate[], today: Day): Day | null {
  return plants
    .flatMap(({ nextDue, treatmentNextDue = null }) => [nextDue, treatmentNextDue])
    .reduce<Day | null>(
      (next, due) => (due !== null && due > today && (next === null || due < next) ? due : next),
      null,
    );
}
