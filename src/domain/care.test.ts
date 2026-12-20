import {
  dueAfterIntervalChange,
  firstDue,
  nextDueAfter,
  spreadFirstDueDates,
  type Schedule,
} from './care';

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
    expect(dates[0]).toBe('2027-01-01');
    expect(dates[69]).toBe('2027-01-14');
    const perDay = new Map<string, number>();
    dates.forEach((day) => perDay.set(day, (perDay.get(day) ?? 0) + 1));
    expect([...perDay.values()]).toEqual(Array(14).fill(5));
  });

  it('accepte une liste vide', () => {
    expect(spreadFirstDueDates(0, 7, '2027-01-01')).toEqual([]);
  });
});

describe('firstDue', () => {
  it('part du dernier arrosage', () => {
    expect(firstDue(14, '2027-01-01', '2027-01-01')).toBe('2027-01-15');
    expect(firstDue(14, '2026-12-27', '2027-01-01')).toBe('2027-01-10');
  });

  it('planifie aujourd’hui si l’échéance est déjà passée ou le dernier arrosage inconnu', () => {
    expect(firstDue(7, '2026-12-01', '2027-01-01')).toBe('2027-01-01');
    expect(firstDue(14, null, '2027-01-01')).toBe('2027-01-01');
  });

  it('ne planifie rien sans rythme et refuse un rythme invalide', () => {
    expect(firstDue(null, '2027-01-01', '2027-01-01')).toBeNull();
    expect(() => firstDue(0, null, '2027-01-01')).toThrow(RangeError);
  });
});

describe('dueAfterIntervalChange', () => {
  it('repart de la dernière action', () => {
    expect(dueAfterIntervalChange(7, '2027-01-03', '2027-01-05')).toBe('2027-01-10');
  });

  it('repart d’aujourd’hui sans action', () => {
    expect(dueAfterIntervalChange(7, null, '2027-01-05')).toBe('2027-01-12');
  });

  it('efface l’échéance quand on supprime le rappel', () => {
    expect(dueAfterIntervalChange(null, '2027-01-03', '2027-01-05')).toBeNull();
  });
});
