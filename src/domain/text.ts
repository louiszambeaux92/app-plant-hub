/** Forme comparable d'un texte : sans accents, sans majuscules, sans espaces autour. */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Vrai si le nom contient la recherche, accents et majuscules ignorés. Une recherche vide garde tout. */
export function matchesSearch(name: string, search: string): boolean {
  return normalize(name).includes(normalize(search));
}

/** Tri par nom, accents et majuscules ignorés. */
export function compareNames(a: string, b: string): number {
  const left = normalize(a);
  const right = normalize(b);
  if (left !== right) return left < right ? -1 : 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Nom nettoyé ; refuse un nom vide. */
export function requireName(raw: string): string {
  const name = raw.trim();
  if (name === '') throw new Error('Le nom est obligatoire.');
  return name;
}
