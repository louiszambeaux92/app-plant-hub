import { addDays } from './dates';

describe('addDays', () => {
  it('replanifie 3 jours après une vérification, puis 14 jours après l’arrosage', () => {
    const recheck = addDays('2027-01-01', 3);
    expect(recheck).toBe('2027-01-04');
    expect(addDays(recheck, 14)).toBe('2027-01-18');
  });

  it('franchit les mois, les années et les années bissextiles', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('n’est pas décalé par le changement d’heure', () => {
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
  });
});
