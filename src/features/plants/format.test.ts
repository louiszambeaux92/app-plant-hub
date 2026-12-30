import { formatAction, formatDay, formatInterval, formatLast, formatNextDue } from './format';

const today = '2027-01-10';

it.each([
  ['checked', null, 'Jamais vue'],
  ['watered', null, 'Jamais arrosée'],
  ['checked', '2027-01-10', 'Vue aujourd’hui'],
  ['watered', '2027-01-09', 'Arrosée hier'],
  ['checked', '2026-12-31', 'Vue il y a 10 j'],
] as const)('formate %s le %s : « %s »', (kind, day, expected) => {
  expect(formatLast(kind, day, today)).toBe(expected);
});

it.each([
  [14, 'Vérifier tous les 14 jours'],
  [1, 'Vérifier tous les jours'],
  [null, 'Aucun rappel'],
] as const)('formate le rythme %s : « %s »', (days, expected) => {
  expect(formatInterval(days)).toBe(expected);
});

it.each([
  [null, 'Pas de rappel prévu'],
  ['2027-01-15', 'Prochain rappel dans 5 jours'],
  ['2027-01-11', 'Prochain rappel demain'],
  ['2027-01-10', 'À vérifier aujourd’hui'],
  ['2027-01-09', 'À vérifier depuis 1 jour'],
  ['2027-01-07', 'À vérifier depuis 3 jours'],
] as const)('formate l’échéance %s : « %s »', (nextDue, expected) => {
  expect(formatNextDue(nextDue, today)).toBe(expected);
});

it.each([
  ['2027-01-10', 'Aujourd’hui'],
  ['2027-01-09', 'Hier'],
  ['2027-01-04', 'Il y a 6 jours'],
  ['2027-01-03', '3 janv.'],
  ['2026-12-07', '7 déc. 2026'],
])('formate le jour %s : « %s »', (day, expected) => {
  expect(formatDay(day, today)).toBe(expected);
});

it('nomme les actions de l’historique', () => {
  expect(formatAction('watered')).toBe('Arrosée');
  expect(formatAction('checked')).toBe('Vérifiée, pas arrosée');
  expect(formatAction('postponed')).toBe('Reportée');
});
