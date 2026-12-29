import { and, eq, inArray, isNull, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

import {
  dueAfterIntervalChange,
  firstDue,
  spreadFirstDueDates,
  type ActionType,
} from '../domain/care';
import { addDays, type Day } from '../domain/dates';
import { speciesMatchesSearch, type SpeciesChoice } from '../domain/catalog';
import { compareNames, matchesSearch, requireName } from '../domain/text';
import { setFertilizer, type FertilizerSettings } from './fertilizer-repository';
import { events, infestations, plants, tasks } from './schema';
import type { Context, Database } from './types';

export interface NewPlant {
  name: string;
  roomId: string | null;
  /** Rythme de vérification en jours ; null : aucun rappel. */
  intervalDays: number | null;
  /** Dernier arrosage, en jours avant aujourd'hui (0 : aujourd'hui) ; null : inconnu. */
  lastWateredDaysAgo: number | null;
  /** Chemin relatif de la photo ; absent ou null : pas de photo. */
  photoPath?: string | null;
  /** Espèce choisie dans les suggestions. */
  speciesId?: string | null;
  /** Suivi de l'engrais demandé à l'ajout ; absent : pas de suivi. */
  fertilizer?: FertilizerSettings;
}

export interface PlantSummary {
  id: string;
  name: string;
  roomId: string | null;
  photoPath: string | null;
  /** Identifiant de l'espèce (catalogue ou personnelle) ; null si aucune. */
  speciesId: string | null;
  /** Tâche d'arrosage, à passer aux actions ; null seulement si la base est incohérente. */
  wateringTaskId: string | null;
  intervalDays: number | null;
  nextDue: Day | null;
  lastCheckedOn: Day | null;
  lastWateredOn: Day | null;
  /** Rythme de l'engrais ; null : pas de suivi. */
  fertilizerIntervalDays: number | null;
  /** false : suivi suspendu ; null : aucun apport ni suivi. */
  fertilizerActive: boolean | null;
  fertilizerNextDue: Day | null;
  lastFertilizedOn: Day | null;
  /** Nuisible de l'infestation ouverte ; null : aucune. */
  pest: string | null;
  treatmentTaskId: string | null;
  /** Rythme de contrôle et prochain contrôle ; sans effet hors infestation. */
  treatmentIntervalDays: number | null;
  treatmentNextDue: Day | null;
  lastTreatedOn: Day | null;
}

/** Toutes, sans pièce, ou une pièce donnée. */
export type RoomFilter = 'all' | 'none' | { roomId: string };

export interface PlantFilter {
  room: RoomFilter;
  search: string;
  /** Pour retrouver une plante par son espèce ; sans lui, seul le nom compte. */
  speciesOf?: (speciesId: string | null) => SpeciesChoice | undefined;
}

/**
 * Crée la plante et sa tâche d'arrosage, et renvoie l'identifiant de la plante.
 * Un dernier arrosage connu est enregistré comme une vraie action, à sa date.
 */
export function createPlant(db: Database, context: Context, plant: NewPlant, today: Day): string {
  const name = requireName(plant.name);
  const { intervalDays, lastWateredDaysAgo } = plant;
  if (
    lastWateredDaysAgo !== null &&
    (!Number.isInteger(lastWateredDaysAgo) || lastWateredDaysAgo < 0)
  ) {
    throw new RangeError(`Dernier arrosage invalide : ${lastWateredDaysAgo}`);
  }
  const lastWateredOn = lastWateredDaysAgo === null ? null : addDays(today, -lastWateredDaysAgo);
  const updatedAt = context.now().toISOString();
  const id = context.newId();
  const taskId = context.newId();
  db.transaction((tx) => {
    tx.insert(plants)
      .values({
        id,
        name,
        roomId: plant.roomId,
        photoPath: plant.photoPath ?? null,
        speciesId: plant.speciesId ?? null,
        updatedAt,
      })
      .run();
    tx.insert(tasks)
      .values({
        id: taskId,
        plantId: id,
        kind: 'watering',
        intervalDays,
        nextDue: firstDue(intervalDays, lastWateredOn, today),
        updatedAt,
      })
      .run();
    if (lastWateredOn !== null) {
      tx.insert(events)
        .values({
          id: context.newId(),
          plantId: id,
          taskId,
          type: 'watered',
          day: lastWateredOn,
          // Échéance sans cet arrosage, restaurée s'il est annulé.
          previousDue: firstDue(intervalDays, null, today),
          createdAt: updatedAt,
        })
        .run();
    }
    if (plant.fertilizer) {
      // Horodatage distinct de l'arrosage : ce n'est pas un même geste (voir undoGesture).
      const later = new Date(Date.parse(updatedAt) + 1);
      setFertilizer(tx, { ...context, now: () => later }, id, plant.fertilizer, today);
    }
  });
  return id;
}

export function updatePlant(
  db: Database,
  context: Context,
  id: string,
  changes: {
    name?: string;
    roomId?: string | null;
    photoPath?: string | null;
    speciesId?: string | null;
  },
): void {
  db.update(plants)
    .set({
      ...(changes.name !== undefined && { name: requireName(changes.name) }),
      ...(changes.roomId !== undefined && { roomId: changes.roomId }),
      ...(changes.photoPath !== undefined && { photoPath: changes.photoPath }),
      ...(changes.speciesId !== undefined && { speciesId: changes.speciesId }),
      updatedAt: context.now().toISOString(),
    })
    .where(eq(plants.id, id))
    .run();
}

/** Change le rythme de vérification ; l'échéance repart de la dernière action. */
export function changeWateringInterval(
  db: Database,
  context: Context,
  plantId: string,
  intervalDays: number | null,
  today: Day,
): void {
  db.transaction((tx) => {
    const task = tx
      .select()
      .from(tasks)
      .where(and(eq(tasks.plantId, plantId), eq(tasks.kind, 'watering')))
      .get();
    if (!task) throw new Error(`Tâche d'arrosage introuvable : ${plantId}`);
    if (task.intervalDays === intervalDays) return;

    const last = tx
      .select({ day: sql<Day | null>`max(${events.day})` })
      .from(events)
      .where(eq(events.taskId, task.id))
      .get();
    const nextDue = dueAfterIntervalChange(intervalDays, last?.day ?? null, today);
    tx.update(tasks)
      .set({ intervalDays, nextDue, updatedAt: context.now().toISOString() })
      .where(eq(tasks.id, task.id))
      .run();
  });
}

/**
 * Enregistre la fiche modifiée : nom, pièce, photo, espèce et rythme, en une seule transaction.
 * Une photo ou une espèce absente (undefined) reste inchangée ; null la retire.
 */
export function editPlant(
  db: Database,
  context: Context,
  id: string,
  changes: Omit<NewPlant, 'lastWateredDaysAgo'>,
  today: Day,
): void {
  db.transaction((tx) => {
    updatePlant(tx, context, id, {
      name: changes.name,
      roomId: changes.roomId,
      photoPath: changes.photoPath,
      speciesId: changes.speciesId,
    });
    changeWateringInterval(tx, context, id, changes.intervalDays, today);
  });
}

/**
 * Supprime la plante, ses tâches et son historique.
 * Renvoie le chemin de sa photo, dont le fichier reste à supprimer.
 */
export function deletePlant(db: Database, id: string): string | null {
  return db.transaction((tx) => {
    const row = tx
      .select({ photoPath: plants.photoPath })
      .from(plants)
      .where(eq(plants.id, id))
      .get();
    tx.delete(plants).where(eq(plants.id, id)).run();
    return row?.photoPath ?? null;
  });
}

/**
 * Répartit les premiers rappels des plantes d'une série, dans l'ordre donné et rythme par rythme.
 * Seules les plantes avec un rythme et sans aucune action sont déplacées.
 */
export function spreadFirstDues(
  db: Database,
  context: Context,
  plantIds: string[],
  today: Day,
): void {
  db.transaction((tx) => {
    const untouched = plantIds.flatMap((plantId) => {
      const task = tx
        .select()
        .from(tasks)
        .where(and(eq(tasks.plantId, plantId), eq(tasks.kind, 'watering')))
        .get();
      if (!task || task.intervalDays === null) return [];
      const done = tx.select().from(events).where(eq(events.taskId, task.id)).get();
      return done ? [] : [{ id: task.id, intervalDays: task.intervalDays }];
    });
    const updatedAt = context.now().toISOString();
    // Chaque rythme est étalé à part : des rythmes mélangés ne se tasseraient pas sinon.
    for (const intervalDays of new Set(untouched.map((task) => task.intervalDays))) {
      const group = untouched.filter((task) => task.intervalDays === intervalDays);
      const dues = spreadFirstDueDates(group.length, intervalDays, today);
      group.forEach((task, index) => {
        tx.update(tasks)
          .set({ nextDue: dues[index], updatedAt })
          .where(eq(tasks.id, task.id))
          .run();
      });
    }
  });
}

const lastEventDay = (types: ActionType[]) =>
  sql<Day | null>`(select max(${events.day}) from ${events}
    where ${events.taskId} = ${tasks.id} and ${inArray(events.type, types)})`;

/** Requête des plantes avec leur rythme et leurs dernières dates, à exécuter ou à observer. */
export function selectPlantSummaries(db: Database, condition?: SQL) {
  const fertilizing = alias(tasks, 'fertilizing');
  const treatment = alias(tasks, 'treatment');
  return db
    .select({
      id: plants.id,
      name: plants.name,
      roomId: plants.roomId,
      photoPath: plants.photoPath,
      speciesId: plants.speciesId,
      wateringTaskId: tasks.id,
      intervalDays: tasks.intervalDays,
      nextDue: tasks.nextDue,
      lastCheckedOn: lastEventDay(['watered', 'checked']),
      lastWateredOn: lastEventDay(['watered']),
      fertilizerIntervalDays: fertilizing.intervalDays,
      fertilizerActive: fertilizing.active,
      fertilizerNextDue: fertilizing.nextDue,
      lastFertilizedOn: sql<Day | null>`(select max(${events.day}) from ${events}
        where ${events.taskId} = ${fertilizing.id} and ${events.type} = 'fertilized')`,
      pest: infestations.pest,
      treatmentTaskId: treatment.id,
      treatmentIntervalDays: treatment.intervalDays,
      treatmentNextDue: treatment.nextDue,
      lastTreatedOn: sql<Day | null>`(select max(${events.day}) from ${events}
        where ${events.infestationId} = ${infestations.id} and ${events.type} = 'treated')`,
    })
    .from(plants)
    .leftJoin(tasks, and(eq(tasks.plantId, plants.id), eq(tasks.kind, 'watering')))
    .leftJoin(
      fertilizing,
      and(eq(fertilizing.plantId, plants.id), eq(fertilizing.kind, 'fertilizing')),
    )
    .leftJoin(treatment, and(eq(treatment.plantId, plants.id), eq(treatment.kind, 'treatment')))
    .leftJoin(infestations, and(eq(infestations.plantId, plants.id), isNull(infestations.closedOn)))
    .where(and(isNull(plants.archivedAt), condition));
}

/** Filtre par pièce et par nom, puis trie par nom. */
export function filterPlants(rows: PlantSummary[], filter: PlantFilter): PlantSummary[] {
  const { room, search, speciesOf } = filter;
  return rows
    .filter((plant) =>
      room === 'all'
        ? true
        : room === 'none'
          ? plant.roomId === null
          : plant.roomId === room.roomId,
    )
    .filter(
      (plant) =>
        matchesSearch(plant.name, search) ||
        speciesMatchesSearch(speciesOf?.(plant.speciesId), search),
    )
    .sort((a, b) => compareNames(a.name, b.name));
}

export function listPlants(db: Database, filter: PlantFilter): PlantSummary[] {
  return filterPlants(selectPlantSummaries(db).all(), filter);
}

export function getPlant(db: Database, id: string): PlantSummary | undefined {
  return selectPlantSummaries(db, eq(plants.id, id)).get();
}
