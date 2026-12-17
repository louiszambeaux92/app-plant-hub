import { useCallback, useEffect, useRef, useState } from 'react';

import { recordAction, recordActions, replaceAction, undoEvents } from '@/db/care-repository';
import { context, db } from '@/db/client';
import type { PlantSummary } from '@/db/plant-repository';
import { toDay } from '@/domain/dates';
import { onCollectionReplaced } from '@/features/backup/collection-replaced';

import { actionOf, type Mark, type MarkKind } from './round';

/** Pièces et plantes à voir au début de la tournée : elles restent affichées une fois notées. */
export interface RoundGroup {
  roomId: string | null;
  plantIds: string[];
}

/**
 * Tournée : chaque appui enregistre l'action tout de suite.
 * Les marques sont aussi tenues dans une ref, lue et modifiée sans attendre le rendu :
 * deux appuis rapides sur la même carte s'annulent au lieu d'arroser deux fois.
 * L'état n'en est qu'une copie pour l'affichage.
 */
export function useRound() {
  const [groups, setGroups] = useState<RoundGroup[] | null>(null);
  const marks = useRef(new Map<string, Mark>());
  const [shownMarks, setShownMarks] = useState<ReadonlyMap<string, Mark>>(new Map());
  const refresh = () => setShownMarks(new Map(marks.current));

  const start = (startGroups: RoundGroup[]) => {
    marks.current = new Map();
    refresh();
    setGroups(startGroups);
  };
  // Stable : sert d'abonnement au bouton retour d'Android.
  const stop = useCallback(() => {
    marks.current = new Map();
    setShownMarks(new Map());
    setGroups(null);
  }, []);
  // Un import efface les actions de la tournée : elle se ferme.
  useEffect(() => onCollectionReplaced(stop), [stop]);

  /** Même marque : annule. Autre marque : remplace. Sans marque : enregistre. */
  const toggle = (plant: PlantSummary, kind: MarkKind) => {
    const taskId = plant.wateringTaskId;
    if (!taskId) return;
    const current = marks.current.get(plant.id);
    const today = toDay(new Date());
    if (current?.kind === kind) {
      // Une autre action a suivi (depuis la fiche, par exemple) : l'arrosage reste, la marque aussi.
      if (undoEvents(db, context, [current.eventId]) === 0) return;
      marks.current.delete(plant.id);
    } else {
      const eventId = current
        ? replaceAction(db, context, current.eventId, taskId, actionOf(kind), today)
        : recordAction(db, context, taskId, actionOf(kind), today);
      marks.current.set(plant.id, { kind, eventId });
    }
    refresh();
  };

  /** Arrose d'un coup les plantes pas encore notées. */
  const waterAll = (plants: PlantSummary[]) => {
    const todo = plants.flatMap((plant) =>
      plant.wateringTaskId && !marks.current.has(plant.id)
        ? [{ plantId: plant.id, taskId: plant.wateringTaskId }]
        : [],
    );
    if (todo.length === 0) return;
    const eventIds = recordActions(
      db,
      context,
      todo.map((plant) => plant.taskId),
      actionOf('watered'),
      toDay(new Date()),
    );
    todo.forEach(({ plantId }, index) =>
      marks.current.set(plantId, { kind: 'watered', eventId: eventIds[index] }),
    );
    refresh();
  };

  return {
    groups,
    marks: shownMarks,
    start,
    stop,
    toggle,
    waterAll,
  };
}
