import catalog from '../../assets/catalog/species.json';
import { suggestSpecies, type Species } from './catalog';
import { normalize } from './text';

const names = (query: string) => suggestSpecies(catalog, query).map((species) => species.name);

// Un nom latin : genre, puis espèce, puis cultivar entre apostrophes (« Philodendron 'Birkin' »).
const latinName = /^[A-Z][a-z]+( ×)?( [a-z-]+){0,3}( '[^']+')?$/;

describe('catalogue embarqué', () => {
  it('a des champs remplis et un statut connu', () => {
    for (const species of catalog) {
      expect(species.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(species.name.trim()).not.toBe('');
      expect(species.latin).toMatch(latinName);
      expect(species.family).toMatch(/^[A-Z][a-z]+aceae$/);
      expect(Array.isArray(species.aliases)).toBe(true);
      expect(['à vérifier', 'vérifiée']).toContain(species.status);
    }
  });

  it('n’a ni identifiant, ni nom latin en double', () => {
    expect(new Set(catalog.map((species) => species.id)).size).toBe(catalog.length);
    const latins = catalog.map((species) => normalize(species.latin));
    expect(new Set(latins).size).toBe(latins.length);
  });

  it('n’a aucun nom usuel ni alias porté par deux espèces', () => {
    // Deux espèces sous le même nom rendraient la suggestion ambiguë.
    const owners = new Map<string, string>();
    const clashes: string[] = [];
    for (const species of catalog) {
      for (const label of [species.name, ...species.aliases]) {
        const key = normalize(label);
        const owner = owners.get(key);
        if (owner && owner !== species.id) clashes.push(`${label} : ${owner}, ${species.id}`);
        owners.set(key, species.id);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('pointe les entrées remplacées vers une entrée qui existe', () => {
    const ids = new Set(catalog.map((species) => species.id));
    for (const species of catalog as readonly Species[]) {
      if (species.replacedBy) expect(ids.has(species.replacedBy)).toBe(true);
    }
  });
});

describe('suggestSpecies', () => {
  it('propose sans tenir compte des accents ni des majuscules', () => {
    expect(names('BEGONIA')).toEqual(['Bégonia maculata']);
  });

  it('met les noms usuels avant les noms latins, cinq au plus', () => {
    expect(names('figuier').slice(0, 3)).toEqual([
      'Figuier de Barbarie',
      'Figuier lyre',
      'Figuier pleureur',
    ]);
    expect(names('dracaena')[0]).toBe('Dracaena');
    expect(names('ph')).toHaveLength(5);
  });

  it('trouve par alias, après les noms usuels', () => {
    expect(names('sansevieria')).toEqual(['Langue de belle-mère']);
    expect(names('gruyere')).toEqual(['Monstera']);
  });

  it('ne propose rien avant deux lettres', () => {
    expect(names('m')).toEqual([]);
  });
});
