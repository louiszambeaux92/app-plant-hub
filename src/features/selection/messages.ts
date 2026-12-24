import type { SelectionResult } from '@/db/selection-repository';

export const formatPlantCount = (count: number) => (count > 1 ? `${count} plantes` : '1 plante');

/** Texte du bandeau d'annulation ; null si rien n'a été noté. */
export function formatSelectionResult({ watered, fed }: SelectionResult): string | null {
  const s = (count: number) => (count > 1 ? 's' : '');
  if (fed > 0 && watered === 0) return `Engrais noté pour ${formatPlantCount(fed)}`;
  if (watered === 0) return null;
  const base = `${formatPlantCount(watered)} arrosée${s(watered)}`;
  if (fed === 0) return base;
  // Les nombres diffèrent quand une partie était déjà arrosée ou avait déjà reçu l'engrais.
  return fed === watered ? `${base} avec engrais` : `${base}, engrais pour ${fed}`;
}
