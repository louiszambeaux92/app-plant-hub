import { isFertilizerDue } from './fertilizer';

const tracked = { intervalDays: 30, active: true };

it('propose l’engrais quand l’échéance est passée, tombe aujourd’hui ou est inconnue', () => {
  expect(isFertilizerDue({ ...tracked, nextDue: '2027-01-01' }, '2027-01-02')).toBe(true);
  expect(isFertilizerDue({ ...tracked, nextDue: '2027-01-02' }, '2027-01-02')).toBe(true);
  expect(isFertilizerDue({ ...tracked, nextDue: null }, '2027-01-02')).toBe(true);
});

it('ne le propose pas avant l’échéance, sans suivi ou suspendu', () => {
  expect(isFertilizerDue({ ...tracked, nextDue: '2027-01-03' }, '2027-01-02')).toBe(false);
  expect(isFertilizerDue({ intervalDays: null, active: true, nextDue: null }, '2027-01-02')).toBe(
    false,
  );
  expect(isFertilizerDue({ ...tracked, active: false, nextDue: null }, '2027-01-02')).toBe(false);
});
