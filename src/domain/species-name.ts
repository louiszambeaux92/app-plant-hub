/**
 * Nom d'une plante après le choix d'une espèce : il suit l'espèce tant qu'on n'en a pas saisi un
 * autre. « Aucune espèce » ne donne pas de nom : celui qui est saisi reste.
 */
export function nameAfterSpecies(
  name: string,
  previousSpeciesName: string | undefined,
  speciesName: string,
) {
  const followsSpecies = name.trim() === '' || name === previousSpeciesName;
  return followsSpecies && speciesName ? speciesName : name;
}
