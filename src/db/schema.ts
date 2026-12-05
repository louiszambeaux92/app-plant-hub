import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import type { ActionType, TaskKind } from '../domain/care';

// Chemins relatifs : drizzle-kit ne lit pas l'alias « @/ ».
const id = () => text('id').primaryKey();
const updatedAt = () => text('updated_at').notNull();

export const rooms = sqliteTable('rooms', {
  id: id(),
  name: text('name').notNull(),
  position: integer('position').notNull().default(0),
  updatedAt: updatedAt(),
});

export const customSpecies = sqliteTable('custom_species', {
  id: id(),
  name: text('name').notNull(),
  notes: text('notes'),
  updatedAt: updatedAt(),
});

export const plants = sqliteTable('plants', {
  id: id(),
  name: text('name').notNull(),
  roomId: text('room_id').references(() => rooms.id, { onDelete: 'set null' }),
  /** Identifiant du catalogue embarqué ou d'une espèce personnelle. */
  speciesId: text('species_id'),
  photoPath: text('photo_path'),
  archivedAt: text('archived_at'),
  updatedAt: updatedAt(),
});

const plantId = () =>
  text('plant_id')
    .notNull()
    .references(() => plants.id, { onDelete: 'cascade' });

export const tasks = sqliteTable(
  'tasks',
  {
    id: id(),
    plantId: plantId(),
    kind: text('kind').$type<TaskKind>().notNull(),
    intervalDays: integer('interval_days'),
    nextDue: text('next_due'),
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('tasks_plant_kind').on(table.plantId, table.kind),
    index('tasks_next_due').on(table.nextDue),
  ],
);

export const infestations = sqliteTable('infestations', {
  id: id(),
  plantId: plantId(),
  pest: text('pest').notNull(),
  startedOn: text('started_on').notNull(),
  closedOn: text('closed_on'),
  updatedAt: updatedAt(),
});

export const events = sqliteTable(
  'events',
  {
    id: id(),
    plantId: plantId(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    infestationId: text('infestation_id').references(() => infestations.id, {
      onDelete: 'set null',
    }),
    type: text('type').$type<ActionType>().notNull(),
    day: text('day').notNull(),
    /** Échéance avant l'action, restaurée en cas d'annulation. */
    previousDue: text('previous_due'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('events_task').on(table.taskId)],
);
