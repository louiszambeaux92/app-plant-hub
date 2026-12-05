import { nextDueAfter, spreadFirstDueDates, type Schedule } from './care';

const watering: Schedule = { kind: 'watering', intervalDays: 14, nextDue: '2027-01-01' };

describe('nextDueAfter', () => {
  it('repart de l’arrosage avec le rythme habituel', () => {
    expect(nextDueAfter(watering, { type: 'watered' }, '2027-01-04')).toBe('2027-01-18');
  });

  it.each(['checked', 'postponed'] as const)('utilise le délai choisi pour « %s »', (type) => {
    expect(nextDueAfter(watering, { type, delayDays: 3 }, '2027-01-01')).toBe('2027-01-04');
  });

  it('ne planifie rien après un arrosage sans rythme', () => {
    const free: Schedule = { ...watering, intervalDays: null };
    expect(nextDueAfter(free, { type: 'watered' }, '2027-01-01')).toBeNull();
  });

  it('refuse une action incompatible ou un délai invalide', () => {
    expect(() => nextDueAfter(watering, { type: 'fertilized' }, '2027-01-01')).toThrow();
    expect(() => nextDueAfter(watering, { type: 'checked', delayDays: 0 }, '2027-01-01')).toThrow(
      RangeError,
    );
  });
});

describe('spreadFirstDueDates', () => {
  it('étale les rappels sur la durée du rythme', () => {
    const dates = spreadFirstDueDates(70, 14, '2027-01-01');
    expect(dates[0]).toBe('2027-01-02');
    expect(dates[69]).toBe('2027-01-15');
    const perDay = new Map<string, number>();
    dates.forEach((day) => perDay.set(day, (perDay.get(day) ?? 0) + 1));
    expect([...perDay.values()]).toEqual(Array(14).fill(5));
  });

  it('accepte une liste vide', () => {
    expect(spreadFirstDueDates(0, 7, '2027-01-01')).toEqual([]);
  });
});
