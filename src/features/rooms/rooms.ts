import { normalize } from '@/domain/text';

/** Pièces proposées tant qu'elles n'existent pas (maquette « Pièces »). */
export const suggestedRooms = ['Salon', 'Chambre', 'Cuisine', 'Salle de bain', 'Bureau'] as const;

/** Suggestions qui ne correspondent à aucune pièce existante, accents et majuscules ignorés. */
export function remainingSuggestions(existingNames: string[]): string[] {
  const existing = new Set(existingNames.map(normalize));
  return suggestedRooms.filter((name) => !existing.has(normalize(name)));
}

/** Vrai si une pièce porte déjà ce nom, accents et majuscules ignorés. */
export function isRoomNameTaken(name: string, existingNames: string[]): boolean {
  const wanted = normalize(name);
  return existingNames.some((existing) => normalize(existing) === wanted);
}

/** Déplace un élément d'un cran vers le haut (-1) ou le bas (+1). */
export function move<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return items;
  const result = [...items];
  [result[index], result[target]] = [result[target], result[index]];
  return result;
}
