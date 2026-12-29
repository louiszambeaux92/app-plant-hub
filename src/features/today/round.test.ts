import {
  actionOf,
  formatRoomProgress,
  formatRoundSummary,
  isNoted,
  type CareMark,
  type Mark,
} from './round';

const mark = (kind: Mark['kind']): Mark => ({ kind, eventIds: ['e'] });
const care = (kind: CareMark['kind']): CareMark => ({ kind, eventIds: ['e'] });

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
  expect(formatRoundSummary([], 0, [care('treated'), care('treated'), care('postponed')])).toBe(
    '2 traitements faits, 1 soin à demain',
  );
});

it('ne tient une plante pour notée que quand tout ce qui est prévu l’est', () => {
  const planned = { waterIds: ['a', 'both'], careIds: ['b', 'both'] };
  const marks = new Map([
    ['a', mark('watered')],
    ['both', mark('checked')],
  ]);
  const careMarks = new Map([['b', care('treated')]]);
  expect(isNoted('a', planned, marks, careMarks)).toBe(true);
  expect(isNoted('b', planned, marks, careMarks)).toBe(true);
  expect(isNoted('both', planned, marks, careMarks)).toBe(false);
  careMarks.set('both', care('postponed'));
  expect(isNoted('both', planned, marks, careMarks)).toBe(true);
});

it('compte les plantes notées d’une pièce', () => {
  expect(formatRoomProgress(0, 5)).toBe('0 sur 5 notées');
  expect(formatRoomProgress(1, 1)).toBe('1 sur 1 notée');
});
