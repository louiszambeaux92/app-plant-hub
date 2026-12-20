import { compareNames, normalize } from './text';

/** Espèce du catalogue embarqué (assets/catalog/species.json, format 2). */
export interface Species {
  /** Stable : une plante l'enregistre. Ne change et ne disparaît jamais. */
  id: string;
  /** Nom usuel. */
  name: string;
  latin: string;
  /** Autres noms usuels ou anciens noms (« Sansevieria »). */
  aliases: readonly string[];
  /** Famille botanique (« Araceae »). */
  family: string;
  /** Pour une entrée remplacée par une autre : l'identifiant de la remplaçante. */
  replacedBy?: string;
  /** « à vérifier » ou « vérifiée » : un repère pour la relecture, sans effet dans l'application. */
  status: string;
}

export const maxSuggestions = 5;
/** Nombre de suggestions après « Voir plus ». */
export const moreSuggestions = 30;

/**
 * Espèces dont le nom contient la saisie, accents et majuscules ignorés : les noms usuels, puis les
 * alias, puis les noms latins, et dans chaque groupe ceux qui commencent par la saisie d'abord.
 * À rang égal : par nom, pour que l'ordre du fichier ne change pas les suggestions.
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
    const aliases = species.aliases.map(normalize);
    const latin = normalize(species.latin);
    if (name.startsWith(wanted)) return 0;
    if (name.includes(wanted)) return 1;
    if (aliases.some((alias) => alias.startsWith(wanted))) return 2;
    if (aliases.some((alias) => alias.includes(wanted))) return 3;
    if (latin.startsWith(wanted)) return 4;
    return latin.includes(wanted) ? 5 : undefined;
  };
  return catalog
    .flatMap((species) => {
      const score = rank(species);
      return score === undefined ? [] : [{ species, score }];
    })
    .sort((a, b) => a.score - b.score || compareNames(a.species.name, b.species.name))
    .slice(0, limit)
    .map((match) => match.species);
}
