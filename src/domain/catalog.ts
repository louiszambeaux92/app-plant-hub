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

/** Nombre de résultats de la recherche d'espèce. */
export const maxSpeciesResults = 20;

/** Espèce personnelle : un nom, rien d'autre pour l'instant. */
export interface CustomSpecies {
  id: string;
  name: string;
}

/** Espèce du catalogue ou personnelle, sous une forme commune pour l'affichage et la recherche. */
export interface SpeciesChoice {
  id: string;
  name: string;
  /** Nom latin ; vide pour une espèce personnelle. */
  latin: string;
  aliases: readonly string[];
  custom: boolean;
}

const fromCatalog = (species: Species): SpeciesChoice => ({ ...species, custom: false });
const fromCustom = (species: CustomSpecies): SpeciesChoice => ({
  id: species.id,
  name: species.name,
  latin: '',
  aliases: [],
  custom: true,
});

/**
 * Espèce d'un identifiant : le catalogue d'abord (en suivant `replacedBy`), puis mes espèces.
 * Undefined si l'identifiant ne se résout plus ; la plante le garde quand même.
 */
export function resolveSpecies(
  catalog: readonly Species[],
  custom: readonly CustomSpecies[],
  id: string | null,
): SpeciesChoice | undefined {
  if (id === null) return undefined;
  let entry = catalog.find((species) => species.id === id);
  // Limite : une chaîne de remplacements qui boucle ne doit pas bloquer l'écran.
  for (let steps = 0; entry?.replacedBy && steps < 10; steps++) {
    const next = catalog.find((species) => species.id === entry?.replacedBy);
    if (!next) break;
    entry = next;
  }
  if (entry) return fromCatalog(entry);
  const own = custom.find((species) => species.id === id);
  return own && fromCustom(own);
}

/** Recherche d'espèce : le catalogue et mes espèces, 20 résultats au plus, deux lettres au moins. */
export function searchSpecies(
  catalog: readonly Species[],
  custom: readonly CustomSpecies[],
  query: string,
): SpeciesChoice[] {
  const current = catalog.filter((species) => !species.replacedBy);
  const own: Species[] = custom.map((species) => ({
    ...fromCustom(species),
    family: '',
    status: '',
  }));
  const found = suggestSpecies([...current, ...own], query, maxSpeciesResults);
  const customIds = new Set(custom.map((species) => species.id));
  return found.map((species) => ({ ...species, custom: customIds.has(species.id) }));
}

/** Vrai si la recherche trouve la plante par son espèce : nom, alias ou nom latin. */
export function speciesMatchesSearch(species: SpeciesChoice | undefined, search: string): boolean {
  const wanted = normalize(search);
  if (!species || wanted === '') return false;
  return [species.name, species.latin, ...species.aliases].some((text) =>
    normalize(text).includes(wanted),
  );
}

/**
 * Espèce déjà connue sous ce nom (nom usuel, nom latin ou alias, accents et majuscules ignorés),
 * dans le catalogue puis dans mes espèces.
 */
export function findSpeciesByName(
  catalog: readonly Species[],
  custom: readonly CustomSpecies[],
  name: string,
): SpeciesChoice | undefined {
  const wanted = normalize(name);
  if (wanted === '') return undefined;
  const entry = catalog.find((species) =>
    [species.name, species.latin, ...species.aliases].some((text) => normalize(text) === wanted),
  );
  if (entry) return resolveSpecies(catalog, custom, entry.id);
  const own = custom.find((species) => normalize(species.name) === wanted);
  return own && fromCustom(own);
}
