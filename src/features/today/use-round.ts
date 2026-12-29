import { useCallback, useEffect, useRef, useState } from 'react';

import { hasEvents, recordAction, undoEvents } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { recordFertilizedWatering } from '@/db/fertilizer-repository';
import type { PlantSummary } from '@/db/plant-repository';
import { toDay } from '@/domain/dates';
import { onCollectionReplaced } from '@/features/backup/collection-replaced';

import { careDelayDays } from '@/domain/pests';

import { actionOf, type CareMark, type Mark, type MarkKind, type RoundGroup } from './round';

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
  const careMarks = useRef(new Map<string, CareMark>());
  const [shownCareMarks, setShownCareMarks] = useState<ReadonlyMap<string, CareMark>>(new Map());
  const refresh = useCallback(() => {
    setShownMarks(new Map(marks.current));
    setShownCareMarks(new Map(careMarks.current));
  }, []);
  /** Retire les marques dont l'action a été annulée ailleurs (depuis la fiche, par exemple). */
  const prune = useCallback(() => {
    let removed = false;
    for (const map of [marks.current, careMarks.current]) {
      for (const [plantId, mark] of map) {
        if (hasEvents(db, mark.eventIds)) continue;
        map.delete(plantId);
        removed = true;
      }
    }
    if (removed) refresh();
  }, [refresh]);

  const start = (startGroups: RoundGroup[]) => {
    marks.current = new Map();
    careMarks.current = new Map();
    refresh();
    setStep(0);
    setFinished(false);
    setGroups(startGroups);
  };
  // Stable : sert d'abonnement au bouton retour d'Android.
  const stop = useCallback(() => {
    marks.current = new Map();
    careMarks.current = new Map();
    setShownMarks(new Map());
    setShownCareMarks(new Map());
    setStep(0);
    setFinished(false);
    setGroups(null);
  }, []);
  /** Un nuisible signalé en cours de tournée : son soin est à noter avec le reste. */
  const addCare = (plantId: string) =>
    setGroups(
      (current) =>
        current &&
        current.map((group) =>
          group.plantIds.includes(plantId) && !group.careIds.includes(plantId)
            ? { ...group, careIds: [...group.careIds, plantId] }
            : group,
        ),
    );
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
    prune();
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

  /** Même principe que `toggle`, pour le soin. */
  const toggleCare = (plant: PlantSummary, kind: CareMark['kind']) => {
    const taskId = plant.treatmentTaskId;
    // Infestation clôturée en cours de tournée : plus rien à noter.
    if (!taskId || plant.pest === null) return;
    prune();
    const current = careMarks.current.get(plant.id);
    const today = toDay(new Date());
    if (current?.kind === kind) {
      if (undoEvents(db, context, current.eventIds) === 0) return;
      careMarks.current.delete(plant.id);
    } else {
      const eventId = db.transaction((tx) => {
        if (current) undoEvents(tx, context, current.eventIds);
        const action =
          kind === 'treated' ? { type: kind } : { type: kind, delayDays: careDelayDays };
        return recordAction(tx, context, taskId, action, today);
      });
      careMarks.current.set(plant.id, { kind, eventIds: [eventId] });
    }
    refresh();
  };

  return {
    groups,
    step,
    finished,
    marks: shownMarks,
    careMarks: shownCareMarks,
    toggleCare,
    prune,
    addCare,
    start,
    stop,
    next,
    finish,
    toggle,
  };
}
