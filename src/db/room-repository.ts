import { asc, count, eq, max } from 'drizzle-orm';

import { requireName } from '../domain/text';
import { plants, rooms } from './schema';
import type { Context, Database } from './types';

export type Room = typeof rooms.$inferSelect;

/** Requête des pièces dans l'ordre choisi, à exécuter ou à observer. */
export function selectRooms(db: Database) {
  return db.select().from(rooms).orderBy(asc(rooms.position), asc(rooms.name));
}

export function listRooms(db: Database): Room[] {
  return selectRooms(db).all();
}

/** Crée une pièce à la fin de la liste et renvoie son identifiant. */
export function createRoom(db: Database, context: Context, name: string): string {
  const id = context.newId();
  const last = db
    .select({ position: max(rooms.position) })
    .from(rooms)
    .get();
  db.insert(rooms)
    .values({
      id,
      name: requireName(name),
      position: (last?.position ?? -1) + 1,
      updatedAt: context.now().toISOString(),
    })
    .run();
  return id;
}

export function renameRoom(db: Database, context: Context, id: string, name: string): void {
  db.update(rooms)
    .set({ name: requireName(name), updatedAt: context.now().toISOString() })
    .where(eq(rooms.id, id))
    .run();
}

/** Range les pièces dans l'ordre des identifiants donnés. */
export function reorderRooms(db: Database, context: Context, orderedIds: string[]): void {
  const updatedAt = context.now().toISOString();
  db.transaction((tx) => {
    orderedIds.forEach((id, position) => {
      tx.update(rooms).set({ position, updatedAt }).where(eq(rooms.id, id)).run();
    });
  });
}

export function countPlantsInRoom(db: Database, roomId: string): number {
  return (
    db.select({ total: count() }).from(plants).where(eq(plants.roomId, roomId)).get()?.total ?? 0
  );
}

/** Supprime une pièce après avoir déplacé ses plantes (null : sans pièce). */
export function deleteRoom(
  db: Database,
  context: Context,
  id: string,
  moveTo: string | null,
): void {
  if (moveTo === id) throw new Error('Les plantes doivent aller dans une autre pièce.');
  const updatedAt = context.now().toISOString();
  db.transaction((tx) => {
    tx.update(plants).set({ roomId: moveTo, updatedAt }).where(eq(plants.roomId, id)).run();
    tx.delete(rooms).where(eq(rooms.id, id)).run();
  });
}
