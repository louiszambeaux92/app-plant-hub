import { actionOf, formatRoundSummary, type Mark } from './round';

const mark = (kind: Mark['kind']): Mark => ({ kind, eventId: 'e' });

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
});
