import { compareNames, matchesSearch, requireName } from './text';

describe('matchesSearch', () => {
  it('ignore accents, majuscules et espaces', () => {
    expect(matchesSearch('Épipremnum aureum', ' epi')).toBe(true);
    expect(matchesSearch('Calathéa', 'THEA')).toBe(true);
    expect(matchesSearch('Monstera', 'pothos')).toBe(false);
  });

  it('garde tout pour une recherche vide', () => {
    expect(matchesSearch('Monstera', '  ')).toBe(true);
  });
});

describe('compareNames', () => {
  it('trie sans tenir compte des accents ni des majuscules', () => {
    const names = ['pothos', 'Éléphant', 'alocasia', 'Monstera', 'echeveria'];
    expect(names.sort(compareNames)).toEqual([
      'alocasia',
      'echeveria',
      'Éléphant',
      'Monstera',
      'pothos',
    ]);
  });
});

describe('requireName', () => {
  it('nettoie le nom et refuse un nom vide', () => {
    expect(requireName('  Monstera ')).toBe('Monstera');
    expect(() => requireName('   ')).toThrow('Le nom est obligatoire.');
  });
});
