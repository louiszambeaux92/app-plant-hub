import type { ActionType, TaskKind } from './care';
import { addDays, type Day } from './dates';

/** Version du format de data.json. À augmenter quand la structure change. */
export const backupFormat = 1;

/** Contenu de data.json : toute la collection, telle qu'en base. */
export interface BackupData {
  format: typeof backupFormat;
  exportedAt: string;
  rooms: { id: string; name: string; position: number; updatedAt: string }[];
  customSpecies: { id: string; name: string; notes: string | null; updatedAt: string }[];
  plants: {
    id: string;
    name: string;
    roomId: string | null;
    speciesId: string | null;
    photoPath: string | null;
    archivedAt: string | null;
    updatedAt: string;
  }[];
  tasks: {
    id: string;
    plantId: string;
    kind: TaskKind;
    intervalDays: number | null;
    nextDue: Day | null;
    active: boolean;
    updatedAt: string;
  }[];
  infestations: {
    id: string;
    plantId: string;
    pest: string;
    startedOn: Day;
    closedOn: Day | null;
    updatedAt: string;
  }[];
  /** Dans l'ordre d'enregistrement : il départage deux actions de la même milliseconde. */
  events: {
    id: string;
    plantId: string;
    taskId: string;
    infestationId: string | null;
    type: ActionType;
    day: Day;
    previousDue: Day | null;
    createdAt: string;
  }[];
}

/** Refus d'un fichier ; le message est affiché tel quel. */
export class BackupError extends Error {}

export const damaged = 'Ce fichier est abîmé ou n’est pas un export Canopals.';

/** Seuls chemins de photo acceptés : pas de sous-dossier ni de « .. ». */
export const photoPathPattern = /^photos\/[\w-]+\.jpg$/;

type Check = (value: unknown) => boolean;

const text: Check = (value) => typeof value === 'string';
const integer: Check = (value) => Number.isInteger(value);
const flag: Check = (value) => typeof value === 'boolean';
// Le calendrier doit aussi l'accepter : « 2027-02-31 » deviendrait un autre jour.
const day: Check = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;
// Dix ans au plus : au-delà, le calcul d'une échéance finirait par échouer.
const days: Check = (value) =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 3650;
const photo: Check = (value) => typeof value === 'string' && photoPathPattern.test(value);
const oneOf =
  (...values: string[]): Check =>
  (value) =>
    values.includes(value as string);
const orNull =
  (check: Check): Check =>
  (value) =>
    value === null || check(value);

type Table = 'rooms' | 'customSpecies' | 'plants' | 'tasks' | 'infestations' | 'events';
type Shapes = { [T in Table]: Record<keyof BackupData[T][number], Check> };

const shapes: Shapes = {
  rooms: { id: text, name: text, position: integer, updatedAt: text },
  customSpecies: { id: text, name: text, notes: orNull(text), updatedAt: text },
  plants: {
    id: text,
    name: text,
    roomId: orNull(text),
    speciesId: orNull(text),
    photoPath: orNull(photo),
    archivedAt: orNull(text),
    updatedAt: text,
  },
  tasks: {
    id: text,
    plantId: text,
    kind: oneOf('watering', 'fertilizing', 'treatment'),
    intervalDays: orNull(days),
    nextDue: orNull(day),
    active: flag,
    updatedAt: text,
  },
  infestations: {
    id: text,
    plantId: text,
    pest: text,
    startedOn: day,
    closedOn: orNull(day),
    updatedAt: text,
  },
  events: {
    id: text,
    plantId: text,
    taskId: text,
    infestationId: orNull(text),
    type: oneOf('watered', 'checked', 'postponed', 'fertilized', 'treated'),
    day,
    previousDue: orNull(day),
    createdAt: text,
  },
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Lignes d'une table, réduites aux champs connus. */
function readRows<T extends Table>(source: Record<string, unknown>, table: T): BackupData[T] {
  const rows = source[table];
  if (!Array.isArray(rows)) throw new BackupError(damaged);
  const fields = Object.entries<Check>(shapes[table]);
  const ids = new Set<unknown>();
  return rows.map((row) => {
    if (!isObject(row) || !fields.every(([name, check]) => check(row[name]))) {
      throw new BackupError(damaged);
    }
    if (ids.has(row.id)) throw new BackupError(damaged);
    ids.add(row.id);
    return Object.fromEntries(fields.map(([name]) => [name, row[name]]));
  }) as BackupData[T];
}

/** Vérifie que les liens entre les lignes tiennent : la base les refuserait à mi-chemin. */
function checkReferences(data: BackupData): void {
  const ids = (rows: { id: string }[]) => new Set(rows.map((row) => row.id));
  const roomIds = ids(data.rooms);
  const plantIds = ids(data.plants);
  const taskIds = ids(data.tasks);
  const taskKinds = new Set(data.tasks.map((task) => JSON.stringify([task.plantId, task.kind])));

  // Une seule infestation ouverte par plante.
  const open = data.infestations.filter((infestation) => infestation.closedOn === null);

  // Une infestation ouverte sans tâche de soin ne serait jamais rappelée.
  const infested = new Map(data.infestations.map((row) => [row.id, row.plantId]));
  const treated = new Set(
    data.tasks.filter((task) => task.kind === 'treatment').map((task) => task.plantId),
  );

  const valid =
    open.every((infestation) => treated.has(infestation.plantId)) &&
    data.infestations.every((infestation) => infestation.pest.trim() !== '') &&
    data.events.every(
      (event) =>
        event.infestationId === null || infested.get(event.infestationId) === event.plantId,
    ) &&
    new Set(open.map((infestation) => infestation.plantId)).size === open.length &&
    data.plants.every((plant) => plant.roomId === null || roomIds.has(plant.roomId)) &&
    data.tasks.every((task) => plantIds.has(task.plantId)) &&
    taskKinds.size === data.tasks.length &&
    data.infestations.every((infestation) => plantIds.has(infestation.plantId)) &&
    data.events.every((event) => plantIds.has(event.plantId) && taskIds.has(event.taskId));
  if (!valid) throw new BackupError(damaged);
}

/** Lit et contrôle entièrement data.json. Lève BackupError avec un message affichable. */
export function parseBackup(json: string): BackupData {
  let source: unknown;
  try {
    source = JSON.parse(json);
  } catch {
    throw new BackupError(damaged);
  }
  if (!isObject(source) || !Number.isInteger(source.format)) throw new BackupError(damaged);
  if ((source.format as number) > backupFormat) {
    throw new BackupError(
      'Ce fichier vient d’une version plus récente de Canopals. Mettez l’application à jour.',
    );
  }
  const { format, exportedAt } = source;
  if (
    format !== backupFormat ||
    typeof exportedAt !== 'string' ||
    Number.isNaN(Date.parse(exportedAt))
  ) {
    throw new BackupError(damaged);
  }

  const data: BackupData = {
    format: backupFormat,
    exportedAt,
    rooms: readRows(source, 'rooms'),
    customSpecies: readRows(source, 'customSpecies'),
    plants: readRows(source, 'plants'),
    tasks: readRows(source, 'tasks'),
    infestations: readRows(source, 'infestations'),
    events: readRows(source, 'events'),
  };
  checkReferences(data);
  return data;
}
