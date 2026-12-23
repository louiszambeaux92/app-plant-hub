import { useCallback, useEffect, useRef, useState } from 'react';

import { recordAction, undoEvents } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { recordFertilizedWatering } from '@/db/fertilizer-repository';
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
  /** Pièce en cours (rang dans `groups`) ; la tournée avance pièce par pièce. */
  const [step, setStep] = useState(0);
  /** Vrai une fois la dernière pièce validée : le bilan s'affiche. */
  const [finished, setFinished] = useState(false);
  const marks = useRef(new Map<string, Mark>());
  const [shownMarks, setShownMarks] = useState<ReadonlyMap<string, Mark>>(new Map());
  const refresh = () => setShownMarks(new Map(marks.current));

  const start = (startGroups: RoundGroup[]) => {
    marks.current = new Map();
    refresh();
    setStep(0);
    setFinished(false);
    setGroups(startGroups);
  };
  // Stable : sert d'abonnement au bouton retour d'Android.
  const stop = useCallback(() => {
    marks.current = new Map();
    setShownMarks(new Map());
    setStep(0);
    setFinished(false);
    setGroups(null);
  }, []);
  /** Passe à la pièce suivante. */
  const next = () => setStep((current) => current + 1);
  /** Valide la dernière pièce : affiche le bilan. */
  const finish = () => setFinished(true);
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
      if (undoEvents(db, context, current.eventIds) === 0) return;
      marks.current.delete(plant.id);
    } else {
      // Remplacer : l'ancienne marque est annulée et la nouvelle notée, tout ou rien.
      const eventIds = db.transaction((tx) => {
        if (current) undoEvents(tx, context, current.eventIds);
        return kind === 'fertilized'
          ? recordFertilizedWatering(tx, context, plant.id, today).eventIds
          : [recordAction(tx, context, taskId, actionOf(kind), today)];
      });
      marks.current.set(plant.id, { kind, eventIds });
    }
    refresh();
  };

  return {
    groups,
    step,
    finished,
    marks: shownMarks,
    start,
    stop,
    next,
    finish,
    toggle,
  };
}
