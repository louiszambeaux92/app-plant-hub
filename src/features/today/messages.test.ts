import { actionMessage } from './messages';

it('nomme la plante seule', () => {
  expect(actionMessage({ type: 'watered' }, ['Monstera'])).toBe('Monstera arrosée');
  expect(actionMessage({ type: 'checked', delayDays: 3 }, ['Monstera'])).toBe(
    'Monstera vérifiée, à revoir dans 3 jours',
  );
  expect(actionMessage({ type: 'checked', delayDays: 1 }, ['Monstera'])).toBe(
    'Monstera vérifiée, à revoir demain',
  );
  expect(actionMessage({ type: 'postponed', delayDays: 1 }, ['Monstera'])).toBe(
    'Monstera reportée à demain',
  );
});

it('compte les plantes d’une sélection et accorde au pluriel', () => {
  expect(actionMessage({ type: 'watered' }, ['Monstera', 'Pothos', 'Hoya'])).toBe(
    '3 plantes arrosées',
  );
  expect(actionMessage({ type: 'postponed', delayDays: 1 }, ['Monstera', 'Pothos'])).toBe(
    '2 plantes reportées à demain',
  );
});
