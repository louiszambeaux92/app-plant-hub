import { formatLast } from './format';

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
