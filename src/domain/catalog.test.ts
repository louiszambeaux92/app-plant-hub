import catalog from '../../assets/catalog/species.json';
import { suggestSpecies } from './catalog';

const names = (query: string) => suggestSpecies(catalog, query).map((species) => species.name);

it('a un catalogue valide : identifiants uniques et champs remplis', () => {
  expect(new Set(catalog.map((species) => species.id)).size).toBe(catalog.length);
  for (const species of catalog) {
    expect(species.id && species.name && species.latin).toBeTruthy();
    expect(['à vérifier', 'vérifiée']).toContain(species.status);
  }
});

it('propose sans tenir compte des accents ni des majuscules', () => {
  expect(names('BEGONIA')).toEqual(['Bégonia maculata']);
});

it('met les noms usuels avant les noms latins, cinq au plus', () => {
  expect(names('figuier').slice(0, 3)).toEqual([
    'Figuier lyre',
    'Figuier pleureur',
    'Figuier de Barbarie',
  ]);
  expect(names('dracaena')[0]).toBe('Dracaena');
  expect(names('ph')).toHaveLength(5);
});

it('ne propose rien avant deux lettres', () => {
  expect(names('m')).toEqual([]);
});
