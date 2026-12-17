import { File, Paths } from 'expo-file-system';

import type { Day } from '@/domain/dates';

// Un fichier plutôt qu'une table : la date concerne ce téléphone et ne s'exporte pas.
const file = () => new File(Paths.document, 'last-export.txt');

export function saveLastExport(day: Day): void {
  file().write(day);
}

/** Jour du dernier export, ou null. */
export function readLastExport(): Day | null {
  const saved = file();
  if (!saved.exists) return null;
  const day = saved.textSync();
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
}
