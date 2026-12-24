import { formatPlantCount, formatSelectionResult } from './messages';

const result = (watered: number, fed: number) =>
  formatSelectionResult({ eventIds: [], watered, fed });

it('compte les plantes', () => {
  expect(formatPlantCount(1)).toBe('1 plante');
  expect(formatPlantCount(12)).toBe('12 plantes');
});

it('dit ce qui a été noté', () => {
  expect(result(1, 0)).toBe('1 plante arrosée');
  expect(result(3, 0)).toBe('3 plantes arrosées');
  expect(result(3, 3)).toBe('3 plantes arrosées avec engrais');
  expect(result(1, 3)).toBe('1 plante arrosée, engrais pour 3');
  expect(result(0, 2)).toBe('Engrais noté pour 2 plantes');
  expect(result(0, 0)).toBeNull();
});
