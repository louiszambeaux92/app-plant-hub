import { nameAfterSpecies } from './species-name';

it('fait suivre le nom tant qu’aucun autre n’a été saisi', () => {
  expect(nameAfterSpecies('', undefined, 'Pothos')).toBe('Pothos');
  expect(nameAfterSpecies('Pothos', 'Pothos', 'Monstera')).toBe('Monstera');
  expect(nameAfterSpecies('Kiki', 'Pothos', 'Monstera')).toBe('Kiki');
});

it('garde le nom quand on retire l’espèce', () => {
  expect(nameAfterSpecies('Pothos', 'Pothos', '')).toBe('Pothos');
});
