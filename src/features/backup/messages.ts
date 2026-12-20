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

/** Ce que la réinitialisation va supprimer, et le conseil d'exporter d'abord. */
export function resetWarning(plantCount: number, roomCount: number, speciesCount = 0): string {
  const content =
    plantCount === 0 && roomCount === 0 && speciesCount === 0
      ? 'Il n’y a rien à supprimer.'
      : [
          plural(plantCount, 'plante'),
          plural(roomCount, 'pièce'),
          ...(speciesCount > 0
            ? [`${plural(speciesCount, 'espèce')} personnalisée${speciesCount > 1 ? 's' : ''}`]
            : []),
          'l’historique et les photos',
        ].join(', ') + ' seront supprimés.';
  return `${content}\n\nCette action est définitive. Pour pouvoir revenir en arrière, exportez d’abord vos plantes.`;
}
