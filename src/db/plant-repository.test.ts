/**
 * @jest-environment node
 */
import { eq } from 'drizzle-orm';

import { recordAction, undoLastAction } from './care-repository';
import {
  changeWateringInterval,
  createPlant,
  deletePlant,
  editPlant,
  getPlant,
  listPlants,
  updatePlant,
  type NewPlant,
} from './plant-repository';
import { createRoom } from './room-repository';
import { events, tasks } from './schema';
import { createTestDatabase } from './test-database';

const today = '2027-01-01';
const monstera: NewPlant = {
  name: 'Monstera',
  roomId: null,
  intervalDays: 14,
  lastWateredDaysAgo: null,
};

function wateringTaskId(db: ReturnType<typeof createTestDatabase>['db'], plantId: string) {
  const task = db.select().from(tasks).where(eq(tasks.plantId, plantId)).get();
  if (!task) throw new Error('Tâche absente');
  return task.id;
}

describe('createPlant', () => {
  it('crée la plante et sa tâche d’arrosage', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, { ...monstera, name: ' Monstera ' }, today);
    expect(getPlant(db, id)).toEqual({
      id,
      name: 'Monstera',
      roomId: null,
      photoPath: null,
      speciesId: null,
      wateringTaskId: wateringTaskId(db, id),
      intervalDays: 14,
      nextDue: today,
      lastCheckedOn: null,
      lastWateredOn: null,
      fertilizerIntervalDays: null,
      fertilizerActive: null,
      fertilizerNextDue: null,
      lastFertilizedOn: null,
      pest: null,
      treatmentTaskId: null,
      treatmentIntervalDays: null,
      treatmentNextDue: null,
      lastTreatedOn: null,
    });
  });

  it('enregistre le dernier arrosage connu et en déduit la première échéance', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, { ...monstera, lastWateredDaysAgo: 5 }, today);
    expect(getPlant(db, id)).toMatchObject({
      nextDue: '2027-01-10',
      lastCheckedOn: '2026-12-27',
      lastWateredOn: '2026-12-27',
    });
  });

  it('rend la plante à voir aujourd’hui si son arrosage est trop ancien', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, { ...monstera, lastWateredDaysAgo: 30 }, today);
    expect(getPlant(db, id)?.nextDue).toBe(today);
  });

  it('enregistre l’arrosage même sans rythme, sans échéance', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(
      db,
      context,
      { ...monstera, intervalDays: null, lastWateredDaysAgo: 0 },
      today,
    );
    expect(getPlant(db, id)).toMatchObject({ nextDue: null, lastWateredOn: today });
  });

  it('annuler l’arrosage saisi rend la plante à voir aujourd’hui', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, { ...monstera, lastWateredDaysAgo: 2 }, today);
    expect(undoLastAction(db, context, wateringTaskId(db, id))).toBe(true);
    expect(getPlant(db, id)).toMatchObject({ nextDue: today, lastWateredOn: null });
  });

  it('n’écrit rien si le nom est vide', () => {
    const { db, context } = createTestDatabase();
    expect(() => createPlant(db, context, { ...monstera, name: ' ' }, today)).toThrow();
    expect(db.select().from(tasks).all()).toHaveLength(0);
  });
});

it('modifie le nom et la pièce', () => {
  const { db, context } = createTestDatabase();
  const salon = createRoom(db, context, 'Salon');
  const id = createPlant(db, context, monstera, today);
  updatePlant(db, context, id, { name: 'Monstera du salon', roomId: salon });
  expect(getPlant(db, id)).toMatchObject({ name: 'Monstera du salon', roomId: salon });
  updatePlant(db, context, id, { roomId: null });
  expect(getPlant(db, id)).toMatchObject({ name: 'Monstera du salon', roomId: null });
});

it('déduit les dates de dernière vérification et de dernier arrosage', () => {
  const { db, context } = createTestDatabase();
  const id = createPlant(db, context, monstera, today);
  const taskId = wateringTaskId(db, id);
  recordAction(db, context, taskId, { type: 'watered' }, '2027-01-02');
  recordAction(db, context, taskId, { type: 'checked', delayDays: 3 }, '2027-01-10');
  recordAction(db, context, taskId, { type: 'postponed', delayDays: 2 }, '2027-01-13');
  expect(getPlant(db, id)).toMatchObject({
    lastCheckedOn: '2027-01-10',
    lastWateredOn: '2027-01-02',
  });
});

describe('changeWateringInterval', () => {
  it('repart de la dernière action', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, monstera, today);
    recordAction(db, context, wateringTaskId(db, id), { type: 'watered' }, '2027-01-03');
    changeWateringInterval(db, context, id, 7, '2027-01-05');
    expect(getPlant(db, id)).toMatchObject({ intervalDays: 7, nextDue: '2027-01-10' });
  });

  it('repart d’aujourd’hui sans action, et efface l’échéance sans rappel', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, monstera, today);
    changeWateringInterval(db, context, id, 7, '2027-01-05');
    expect(getPlant(db, id)?.nextDue).toBe('2027-01-12');
    changeWateringInterval(db, context, id, null, '2027-01-05');
    expect(getPlant(db, id)).toMatchObject({ intervalDays: null, nextDue: null });
  });

  it('garde un report en cours si le rythme ne change pas', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, monstera, today);
    recordAction(db, context, wateringTaskId(db, id), { type: 'checked', delayDays: 3 }, today);
    changeWateringInterval(db, context, id, 14, today);
    expect(getPlant(db, id)?.nextDue).toBe('2027-01-04');
  });
});

describe('editPlant', () => {
  it('enregistre le nom, la pièce et le rythme', () => {
    const { db, context } = createTestDatabase();
    const salon = createRoom(db, context, 'Salon');
    const id = createPlant(db, context, monstera, today);
    editPlant(db, context, id, { name: 'Monstera', roomId: salon, intervalDays: 7 }, '2027-01-03');
    expect(getPlant(db, id)).toMatchObject({
      roomId: salon,
      intervalDays: 7,
      nextDue: '2027-01-10',
    });
  });

  it('annule tout si le rythme est refusé', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, monstera, today);
    expect(() =>
      editPlant(db, context, id, { name: 'Autre nom', roomId: null, intervalDays: 0 }, today),
    ).toThrow(RangeError);
    expect(getPlant(db, id)).toMatchObject({ name: 'Monstera', intervalDays: 14 });
  });
});

it('supprime la plante avec son historique', () => {
  const { db, context } = createTestDatabase();
  const id = createPlant(db, context, monstera, today);
  recordAction(db, context, wateringTaskId(db, id), { type: 'watered' }, today);
  deletePlant(db, id);
  expect(getPlant(db, id)).toBeUndefined();
  expect(db.select().from(events).all()).toHaveLength(0);
});

describe('photo', () => {
  it('enregistre la photo à la création et la renvoie dans la liste', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, { ...monstera, photoPath: 'photos/a.jpg' }, today);
    expect(getPlant(db, id)?.photoPath).toBe('photos/a.jpg');
  });

  it('n’a pas de photo par défaut', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, monstera, today);
    expect(getPlant(db, id)?.photoPath).toBeNull();
  });

  it('change ou retire la photo à la modification, et la garde si elle est absente', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, { ...monstera, photoPath: 'photos/a.jpg' }, today);
    const same = { name: 'Monstera', roomId: null, intervalDays: 14 };
    editPlant(db, context, id, same, today);
    expect(getPlant(db, id)?.photoPath).toBe('photos/a.jpg');
    editPlant(db, context, id, { ...same, photoPath: 'photos/b.jpg' }, today);
    expect(getPlant(db, id)?.photoPath).toBe('photos/b.jpg');
    editPlant(db, context, id, { ...same, photoPath: null }, today);
    expect(getPlant(db, id)?.photoPath).toBeNull();
  });

  it('renvoie la photo de la plante supprimée, pour effacer son fichier', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(db, context, { ...monstera, photoPath: 'photos/a.jpg' }, today);
    expect(deletePlant(db, id)).toBe('photos/a.jpg');
    expect(deletePlant(db, id)).toBeNull();
  });
});

describe('listPlants', () => {
  function collection() {
    const { db, context } = createTestDatabase();
    const salon = createRoom(db, context, 'Salon');
    const chambre = createRoom(db, context, 'Chambre');
    const add = (name: string, roomId: string | null) =>
      createPlant(db, context, { ...monstera, name, roomId }, today);
    add('pothos', salon);
    add('Épipremnum', salon);
    add('Alocasia', chambre);
    add('Calathea', null);
    return { db, salon };
  }
  const names = (plants: { name: string }[]) => plants.map((plant) => plant.name);

  it('liste toutes les plantes triées par nom', () => {
    const { db } = collection();
    expect(names(listPlants(db, { room: 'all', search: '' }))).toEqual([
      'Alocasia',
      'Calathea',
      'Épipremnum',
      'pothos',
    ]);
  });

  it('filtre par pièce ou sans pièce', () => {
    const { db, salon } = collection();
    expect(names(listPlants(db, { room: { roomId: salon }, search: '' }))).toEqual([
      'Épipremnum',
      'pothos',
    ]);
    expect(names(listPlants(db, { room: 'none', search: '' }))).toEqual(['Calathea']);
  });

  it('cherche par nom en ignorant les accents', () => {
    const { db, salon } = collection();
    expect(names(listPlants(db, { room: 'all', search: 'epi' }))).toEqual(['Épipremnum']);
    expect(names(listPlants(db, { room: { roomId: salon }, search: 'calat' }))).toEqual([]);
  });
});

describe('espèce', () => {
  it('enregistre l’espèce à la création, la change et l’efface à la modification', () => {
    const { db, context } = createTestDatabase();
    const id = createPlant(
      db,
      context,
      { ...monstera, name: 'Kiki', speciesId: 'monstera-deliciosa' },
      today,
    );
    expect(getPlant(db, id)?.speciesId).toBe('monstera-deliciosa');
    editPlant(db, context, id, { ...monstera, name: 'Kiki', speciesId: 'perso-1' }, today);
    expect(getPlant(db, id)?.speciesId).toBe('perso-1');
    // Absente : inchangée.
    editPlant(db, context, id, { ...monstera, name: 'Kiki' }, today);
    expect(getPlant(db, id)?.speciesId).toBe('perso-1');
    editPlant(db, context, id, { ...monstera, name: 'Kiki', speciesId: null }, today);
    expect(getPlant(db, id)?.speciesId).toBeNull();
  });

  it('retrouve une plante par son espèce, sans changer son nom', () => {
    const { db, context } = createTestDatabase();
    createPlant(db, context, { ...monstera, name: 'Kiki', speciesId: 'monstera-deliciosa' }, today);
    createPlant(db, context, { ...monstera, name: 'Rex' }, today);
    const speciesOf = (id: string | null) =>
      id === 'monstera-deliciosa'
        ? { id, name: 'Monstera', latin: 'Monstera deliciosa', aliases: [], custom: false }
        : undefined;
    const found = (search: string, withSpecies = true) =>
      listPlants(db, { room: 'all', search, speciesOf: withSpecies ? speciesOf : undefined }).map(
        (plant) => plant.name,
      );
    expect(found('monstera')).toEqual(['Kiki']);
    expect(found('DELICIOSA')).toEqual(['Kiki']);
    expect(found('rex')).toEqual(['Rex']);
    expect(found('monstera', false)).toEqual([]);
  });
});
