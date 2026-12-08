import { addDays, daysBetween, msUntilNextDay, toDay } from './dates';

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

describe('toDay', () => {
  it('donne le jour local', () => {
    expect(toDay(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
    expect(toDay(new Date(2027, 11, 31, 0, 1))).toBe('2027-12-31');
  });
});

describe('daysBetween', () => {
  it('compte les jours, même au changement d’heure', () => {
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
    expect(daysBetween('2027-01-10', '2027-01-01')).toBe(-9);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
  });
});

describe('msUntilNextDay', () => {
  it('attend le prochain minuit local, plus une seconde', () => {
    expect(msUntilNextDay(new Date(2027, 0, 1, 23, 59, 0))).toBe(61_000);
    expect(msUntilNextDay(new Date(2027, 0, 1, 0, 0, 0))).toBe(86_401_000);
  });

  it('tombe le jour suivant', () => {
    const now = new Date(2027, 0, 31, 18, 30);
    expect(toDay(new Date(now.getTime() + msUntilNextDay(now)))).toBe('2027-02-01');
  });
});
