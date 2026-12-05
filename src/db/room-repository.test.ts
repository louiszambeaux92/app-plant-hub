/**
 * @jest-environment node
 */
import { eq } from 'drizzle-orm';

import {
  countPlantsInRoom,
  createRoom,
  deleteRoom,
  listRooms,
  renameRoom,
  reorderRooms,
} from './room-repository';
import { plants } from './schema';
import { createTestDatabase } from './test-database';

const updatedAt = '2027-01-01T00:00:00Z';

it('crée les pièces à la suite et les renomme', () => {
  const { db, context } = createTestDatabase();
  const salon = createRoom(db, context, ' Salon ');
  createRoom(db, context, 'Chambre');
  renameRoom(db, context, salon, 'Séjour');
  expect(listRooms(db).map((room) => [room.name, room.position])).toEqual([
    ['Séjour', 0],
    ['Chambre', 1],
  ]);
});

it('refuse un nom vide', () => {
  const { db, context } = createTestDatabase();
  expect(() => createRoom(db, context, '  ')).toThrow();
  expect(listRooms(db)).toHaveLength(0);
});

it('réordonne les pièces', () => {
  const { db, context } = createTestDatabase();
  const salon = createRoom(db, context, 'Salon');
  const chambre = createRoom(db, context, 'Chambre');
  const bureau = createRoom(db, context, 'Bureau');
  reorderRooms(db, context, [bureau, salon, chambre]);
  expect(listRooms(db).map((room) => room.name)).toEqual(['Bureau', 'Salon', 'Chambre']);
});

describe('deleteRoom', () => {
  function withPlants() {
    const { db, context } = createTestDatabase();
    const salon = createRoom(db, context, 'Salon');
    const chambre = createRoom(db, context, 'Chambre');
    db.insert(plants)
      .values([
        { id: 'p1', name: 'Monstera', roomId: salon, updatedAt },
        { id: 'p2', name: 'Pothos', roomId: salon, updatedAt },
        { id: 'p3', name: 'Hoya', roomId: chambre, updatedAt },
      ])
      .run();
    const roomOf = (id: string) => db.select().from(plants).where(eq(plants.id, id)).get()?.roomId;
    return { db, context, salon, chambre, roomOf };
  }

  it('compte les plantes concernées', () => {
    const { db, salon } = withPlants();
    expect(countPlantsInRoom(db, salon)).toBe(2);
  });

  it('déplace les plantes dans une autre pièce', () => {
    const { db, context, salon, chambre, roomOf } = withPlants();
    deleteRoom(db, context, salon, chambre);
    expect([roomOf('p1'), roomOf('p2'), roomOf('p3')]).toEqual([chambre, chambre, chambre]);
    expect(listRooms(db).map((room) => room.name)).toEqual(['Chambre']);
  });

  it('peut laisser les plantes sans pièce', () => {
    const { db, context, salon, roomOf } = withPlants();
    deleteRoom(db, context, salon, null);
    expect(roomOf('p1')).toBeNull();
  });

  it('refuse de déplacer les plantes dans la pièce supprimée', () => {
    const { db, context, salon } = withPlants();
    expect(() => deleteRoom(db, context, salon, salon)).toThrow();
    expect(listRooms(db)).toHaveLength(2);
  });
});
