/** Actions et réglages sur plusieurs plantes à la fois. Chacune est tout ou rien. */
import { inArray } from 'drizzle-orm';

import type { Day } from '../domain/dates';
import { recordAction } from './care-repository';
import { recordFertilizedWatering, setFertilizer } from './fertilizer-repository';
import { openInfestation, type InfestationReport } from './infestation-repository';
import { changeWateringInterval, selectPlantSummaries } from './plant-repository';
import { plants } from './schema';
import type { Context, Database } from './types';

export interface SelectionResult {
  /** Événements créés, pour l'annulation. */
  eventIds: string[];
  /** Plantes arrosées. */
  watered: number;
  /** Plantes ayant reçu de l'engrais. */
  fed: number;
}

/** Les plantes choisies qui existent encore : l'une a pu être supprimée entre-temps. */
function findPlants(db: Database, plantIds: string[]) {
  return selectPlantSummaries(db, inArray(plants.id, plantIds)).all();
}

/** « Arrosées » : une plante déjà arrosée aujourd'hui ne l'est pas une seconde fois. */
export function waterPlants(
  db: Database,
  context: Context,
  plantIds: string[],
  today: Day,
): SelectionResult {
  return db.transaction((tx) => {
    const eventIds = findPlants(tx, plantIds).flatMap((plant) =>
      plant.wateringTaskId === null || plant.lastWateredOn === today
        ? []
        : [recordAction(tx, context, plant.wateringTaskId, { type: 'watered' }, today)],
    );
    return { eventIds, watered: eventIds.length, fed: 0 };
  });
}

/** « Arrosées avec engrais » : ce qui est déjà noté aujourd'hui ne l'est pas une seconde fois. */
export function feedPlants(
  db: Database,
  context: Context,
  plantIds: string[],
  today: Day,
): SelectionResult {
  return db.transaction((tx) => {
    const feedings = findPlants(tx, plantIds).map((plant) =>
      recordFertilizedWatering(tx, context, plant.id, today),
    );
    return {
      eventIds: feedings.flatMap((feeding) => feeding.eventIds),
      watered: feedings.filter((feeding) => feeding.watered).length,
      fed: feedings.filter((feeding) => feeding.fed).length,
    };
  });
}

/** Change le rythme de vérification ; chaque échéance repart de la dernière action de la plante. */
export function setWateringIntervals(
  db: Database,
  context: Context,
  plantIds: string[],
  intervalDays: number | null,
  today: Day,
): void {
  db.transaction((tx) => {
    for (const plant of findPlants(tx, plantIds)) {
      changeWateringInterval(tx, context, plant.id, intervalDays, today);
    }
  });
}

/** Signale le même nuisible ; les plantes qui ont déjà une infestation ouverte sont laissées. */
export function openInfestations(
  db: Database,
  context: Context,
  plantIds: string[],
  report: InfestationReport,
  today: Day,
): void {
  db.transaction((tx) => {
    for (const plant of findPlants(tx, plantIds)) {
      openInfestation(tx, context, plant.id, report, today);
    }
  });
}

/**
 * Règle le même rythme d'engrais, y compris sur les plantes déjà suivies. Le dernier apport de
 * chacune est conservé, et un suivi suspendu reprend.
 */
export function setFertilizers(
  db: Database,
  context: Context,
  plantIds: string[],
  intervalDays: number,
  today: Day,
): void {
  db.transaction((tx) => {
    for (const plant of findPlants(tx, plantIds)) {
      setFertilizer(tx, context, plant.id, { intervalDays, lastFedDaysAgo: null }, today);
    }
  });
}
