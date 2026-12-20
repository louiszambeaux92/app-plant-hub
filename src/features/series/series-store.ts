import { File, Paths } from 'expo-file-system';

/** Série d'ajouts en cours : tant que la pièce n'est pas terminée, elle peut être reprise. */
export interface Series {
  roomId: string | null;
  /** Rythme de la dernière plante ajoutée, présélectionné pour la suivante ; null : aucun. */
  intervalDays: number | null;
  /** Plantes déjà ajoutées, dans l'ordre. */
  plantIds: string[];
}

// Un fichier plutôt qu'une table : un état passager, propre à ce téléphone.
const file = () => new File(Paths.document, 'series.json');

export function saveSeries(series: Series): void {
  file().write(JSON.stringify(series));
}

/** La série en cours, ou null s'il n'y en a pas (ou si le fichier est illisible). */
export function readSeries(): Series | null {
  try {
    const saved = file();
    if (!saved.exists) return null;
    const { roomId, intervalDays, plantIds } = JSON.parse(saved.textSync());
    const valid =
      (roomId === null || typeof roomId === 'string') &&
      (intervalDays === null || (Number.isInteger(intervalDays) && intervalDays > 0)) &&
      Array.isArray(plantIds) &&
      plantIds.every((id) => typeof id === 'string');
    return valid ? { roomId, intervalDays, plantIds } : null;
  } catch {
    return null;
  }
}

export function clearSeries(): void {
  const saved = file();
  if (saved.exists) saved.delete();
}
