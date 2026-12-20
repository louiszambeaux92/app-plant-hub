/**
 * @jest-environment node
 */
import type { Species } from '../domain/catalog';
import { createCustomSpecies, listCustomSpecies } from './species-repository';
import { createTestDatabase } from './test-database';

const catalog: Species[] = [
  {
    id: 'monstera-deliciosa',
    name: 'Monstera',
    latin: 'Monstera deliciosa',
    aliases: ['Faux philodendron'],
    family: 'Araceae',
    status: 'vérifiée',
  },
];

it('crée une espèce personnelle et la liste par nom', () => {
  const { db, context } = createTestDatabase();
  createCustomSpecies(db, context, catalog, 'Hoya linearis');
  createCustomSpecies(db, context, catalog, '  Ficus audrey ');
  expect(listCustomSpecies(db).map((species) => species.name)).toEqual([
    'Ficus audrey',
    'Hoya linearis',
  ]);
});

it('renvoie l’espèce existante au lieu d’un doublon, accents et majuscules ignorés', () => {
  const { db, context } = createTestDatabase();
  const first = createCustomSpecies(db, context, catalog, 'Hoya linearis');
  expect(createCustomSpecies(db, context, catalog, 'HOYA Linéaris')).toBe(first);
  expect(createCustomSpecies(db, context, catalog, 'monstera')).toBe('monstera-deliciosa');
  expect(createCustomSpecies(db, context, catalog, 'Faux philodendron')).toBe('monstera-deliciosa');
  expect(listCustomSpecies(db)).toHaveLength(1);
});

it('refuse un nom vide', () => {
  const { db, context } = createTestDatabase();
  expect(() => createCustomSpecies(db, context, catalog, '  ')).toThrow();
  expect(listCustomSpecies(db)).toEqual([]);
});
