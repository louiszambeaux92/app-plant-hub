import { actionOf, allMarked, formatRoomProgress, formatRoundSummary, type Mark } from './round';

const mark = (kind: Mark['kind']): Mark => ({ kind, eventIds: ['e'] });

it('traduit la marque en action', () => {
  expect(actionOf('watered')).toEqual({ type: 'watered' });
  expect(actionOf('checked')).toEqual({ type: 'checked', delayDays: 3 });
});

it('résume la tournée en accordant au pluriel et en omettant les zéros', () => {
  const marks = [mark('watered'), mark('watered'), mark('checked')];
  expect(formatRoundSummary(marks, 3)).toBe('2 arrosées, 1 vérifiée, 3 pas vues');
  expect(formatRoundSummary([mark('checked')], 0)).toBe('1 vérifiée');
  expect(formatRoundSummary([], 1)).toBe('1 pas vue');
  expect(formatRoundSummary([], 0)).toBe('Aucune plante notée');
  expect(formatRoundSummary([mark('watered'), mark('fertilized')], 0)).toBe(
    '2 arrosées (dont 1 avec engrais)',
  );
});

it('ne valide une pièce que quand chaque plante a une action', () => {
  const marks = new Map([
    ['a', mark('watered')],
    ['b', mark('checked')],
  ]);
  expect(allMarked(['a', 'b'], marks)).toBe(true);
  expect(allMarked(['a', 'b', 'c'], marks)).toBe(false);
  expect(allMarked([], marks)).toBe(true);
});

it('compte les plantes notées d’une pièce', () => {
  expect(formatRoomProgress(0, 5)).toBe('0 sur 5 notées');
  expect(formatRoomProgress(1, 1)).toBe('1 sur 1 notée');
});
