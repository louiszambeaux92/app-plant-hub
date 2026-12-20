import { normalize } from './text';

/** Espèce du catalogue embarqué (assets/catalog/species.json). */
export interface Species {
  id: string;
  name: string;
  latin: string;
  status: string;
}

export const maxSuggestions = 5;

/**
 * Espèces dont le nom contient la saisie, accents et majuscules ignorés : les noms usuels avant les
 * noms latins, et dans chaque groupe ceux qui commencent par la saisie d'abord.
 */
export function suggestSpecies(
  catalog: readonly Species[],
  query: string,
  limit: number = maxSuggestions,
): Species[] {
  const wanted = normalize(query);
  if (wanted.length < 2) return [];
  const rank = (species: Species) => {
    const name = normalize(species.name);
    const latin = normalize(species.latin);
    if (name.startsWith(wanted)) return 0;
    if (name.includes(wanted)) return 1;
    if (latin.startsWith(wanted)) return 2;
    return latin.includes(wanted) ? 3 : undefined;
  };
  return catalog
    .flatMap((species) => {
      const score = rank(species);
      return score === undefined ? [] : [{ species, score }];
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((match) => match.species);
}
