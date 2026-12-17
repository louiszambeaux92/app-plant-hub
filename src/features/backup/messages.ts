import type { BackupData } from '@/domain/backup';
import { toDay, type Day } from '@/domain/dates';
import { formatDay } from '@/features/plants/format';

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;
const dayInSentence = (day: Day, today: Day) => formatDay(day, today).toLocaleLowerCase('fr');

export function formatLastExport(day: Day | null, today: Day): string {
  // « Préparé » : Android ne dit pas si le partage a abouti.
  if (day === null) return 'Jamais exporté';
  return `Dernier fichier préparé : ${dayInSentence(day, today)}`;
}

/** Ce que contient le fichier et ce que l'import fera perdre. */
export function importWarning(
  data: BackupData,
  photoCount: number,
  currentPlants: number,
  today: Day,
): string {
  const day = dayInSentence(toDay(new Date(data.exportedAt)), today);
  const content = `Export (${day}) : ${plural(data.plants.length, 'plante')}, ${plural(photoCount, 'photo')}.`;
  const loss =
    currentPlants === 0
      ? 'Ce téléphone n’a pas encore de plante. Ses pièces seront remplacées.'
      : `Tout ce qui est sur ce téléphone sera remplacé (${plural(currentPlants, 'plante')} et l’historique), pièces comprises.`;
  return `${content}\n\n${loss}`;
}
