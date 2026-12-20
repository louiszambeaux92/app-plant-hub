import publishedIds from '../../assets/catalog/published-ids.json';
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

  it('garde tous les identifiants déjà publiés', () => {
    // Une plante enregistre l'identifiant de son espèce : il ne doit jamais disparaître.
    // Une fusion se fait avec `replacedBy`. Après chaque fusion, compléter published-ids.json.
    const ids = new Set(catalog.map((species) => species.id));
    expect(publishedIds.filter((id) => !ids.has(id))).toEqual([]);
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

  it('range chaque genre dans une seule famille', () => {
    const families = new Map<string, Set<string>>();
    for (const species of catalog) {
      const genus = species.latin.split(' ')[0];
      families.set(genus, (families.get(genus) ?? new Set()).add(species.family));
    }
    const mixed = [...families].filter(([, set]) => set.size > 1).map(([genus]) => genus);
    expect(mixed).toEqual([]);
  });

  it('pointe les entrées remplacées vers une entrée qui existe', () => {
    const ids = new Set(catalog.map((species) => species.id));
    for (const species of catalog as readonly Species[]) {
      if (species.replacedBy) expect(ids.has(species.replacedBy)).toBe(true);
    }
  });
});

const sample: Species[] = [
  {
    id: 'a',
    name: 'Bégonia maculata',
    latin: 'Begonia maculata',
    aliases: [],
    family: 'Begoniaceae',
    status: 'à vérifier',
  },
  {
    id: 'b',
    name: 'Figuier lyre',
    latin: 'Ficus lyrata',
    aliases: [],
    family: 'Moraceae',
    status: 'à vérifier',
  },
  {
    id: 'c',
    name: 'Figuier pleureur',
    latin: 'Ficus benjamina',
    aliases: [],
    family: 'Moraceae',
    status: 'à vérifier',
  },
  {
    id: 'd',
    name: 'Langue de belle-mère',
    latin: 'Dracaena trifasciata',
    aliases: ['Sansevieria'],
    family: 'Asparagaceae',
    status: 'à vérifier',
  },
  {
    id: 'e',
    name: 'Monstera',
    latin: 'Monstera deliciosa',
    aliases: ['Plante gruyère'],
    family: 'Araceae',
    status: 'à vérifier',
  },
  {
    id: 'f',
    name: 'Plante mystère',
    latin: 'Figus mysterii',
    aliases: [],
    family: 'Moraceae',
    status: 'à vérifier',
  },
];
const sampleNames = (query: string) => suggestSpecies(sample, query).map((species) => species.name);

describe('suggestSpecies', () => {
  it('propose sans tenir compte des accents ni des majuscules', () => {
    expect(sampleNames('BEGONIA')).toEqual(['Bégonia maculata']);
  });

  it('met les noms usuels avant les noms latins, par nom à rang égal', () => {
    expect(sampleNames('fig')).toEqual(['Figuier lyre', 'Figuier pleureur', 'Plante mystère']);
  });

  it('trouve par alias', () => {
    expect(sampleNames('sansevieria')).toEqual(['Langue de belle-mère']);
    expect(sampleNames('gruyere')).toEqual(['Monstera']);
  });

  it('ne propose rien avant deux lettres, et cinq résultats au plus', () => {
    expect(sampleNames('m')).toEqual([]);
    expect(names('ph').length).toBeLessThanOrEqual(5);
    expect(names('spathi')[0]).toBe('Spathiphyllum');
    expect(names('fleur de lune')).toContain('Spathiphyllum');
    expect(names('peace lily')).toContain('Spathiphyllum');
  });

  it('trouve les espèces du vrai catalogue', () => {
    expect(names('monstera')[0]).toBe('Monstera');
    expect(names('sansevieria').length).toBeGreaterThan(0);
  });
});
