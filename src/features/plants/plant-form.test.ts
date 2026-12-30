import {
  emptyPlantForm,
  firstReminderHint,
  intervalChoiceOf,
  intervalDaysOf,
  lastWateredDaysAgoOf,
  readPlantForm,
  type PlantFormValues,
} from './plant-form';

describe('intervalDaysOf', () => {
  it('lit les durées proposées, tapées ou l’absence de rappel', () => {
    expect(intervalDaysOf({ kind: 'preset', days: 7 })).toBe(7);
    expect(intervalDaysOf({ kind: 'custom', text: ' 10 ' })).toBe(10);
    expect(intervalDaysOf({ kind: 'none' })).toBeNull();
  });

  it.each(['', '0', '-3', '2.5', 'dix', '366'])('refuse « %s »', (text) => {
    expect(intervalDaysOf({ kind: 'custom', text })).toBeUndefined();
  });
});

describe('intervalChoiceOf', () => {
  it('retrouve le choix d’un rythme enregistré', () => {
    expect(intervalChoiceOf(14)).toEqual({ kind: 'preset', days: 14 });
    expect(intervalChoiceOf(10)).toEqual({ kind: 'custom', text: '10' });
    expect(intervalChoiceOf(null)).toEqual({ kind: 'none' });
  });
});

describe('readPlantForm', () => {
  const values: PlantFormValues = { ...emptyPlantForm, name: '  Monstera ', roomId: 'r1' };

  it('renvoie la plante à créer', () => {
    expect(readPlantForm(values)).toEqual({
      plant: {
        name: 'Monstera',
        roomId: 'r1',
        speciesId: null,
        intervalDays: 14,
        lastWateredDaysAgo: 0,
      },
    });
  });

  it('signale un nom vide, une durée et un dernier arrosage invalides', () => {
    const result = readPlantForm({
      ...values,
      name: ' ',
      interval: { kind: 'custom', text: '0' },
      lastWatered: { kind: 'daysAgo', text: '' },
    });
    expect(result.plant).toBeUndefined();
    expect(Object.keys(result.errors ?? {})).toEqual(['name', 'interval', 'lastWatered']);
  });
});

describe('lastWateredDaysAgoOf', () => {
  it('lit aujourd’hui, un nombre de jours ou l’inconnu', () => {
    expect(lastWateredDaysAgoOf({ kind: 'today' })).toBe(0);
    expect(lastWateredDaysAgoOf({ kind: 'daysAgo', text: ' 5 ' })).toBe(5);
    expect(lastWateredDaysAgoOf({ kind: 'unknown' })).toBeNull();
  });

  it.each(['', '0', '-2', 'cinq', '366'])('refuse « %s »', (text) => {
    expect(lastWateredDaysAgoOf({ kind: 'daysAgo', text })).toBeUndefined();
  });
});

describe('firstReminderHint', () => {
  it('annonce le premier rappel', () => {
    expect(firstReminderHint(14, 0)).toBe('Premier rappel dans 14 jours.');
    expect(firstReminderHint(14, 13)).toBe('Premier rappel demain.');
    expect(firstReminderHint(7, 10)).toBe('La plante sera à vérifier dès aujourd’hui.');
    expect(firstReminderHint(14, null)).toBe('La plante sera à vérifier dès aujourd’hui.');
  });

  it('ne dit rien sans rythme ou si la saisie est invalide', () => {
    expect(firstReminderHint(null, 0)).toBeUndefined();
    expect(firstReminderHint(undefined, 0)).toBeUndefined();
    expect(firstReminderHint(14, undefined)).toBeUndefined();
  });
});

describe('engrais à l’ajout', () => {
  const values = { ...emptyPlantForm, name: 'Monstera' };

  it('reste absent tant qu’il n’est pas demandé', () => {
    expect(readPlantForm(values).plant).not.toHaveProperty('fertilizer');
  });

  it('est transmis avec la plante, et bloque l’envoi si la saisie est invalide', () => {
    const interval = { kind: 'preset', days: 30 } as const;
    const fertilizer = { interval, lastFed: { kind: 'today' } } as const;
    expect(readPlantForm({ ...values, fertilizer }).plant?.fertilizer).toEqual({
      intervalDays: 30,
      lastFedDaysAgo: 0,
    });
    const invalid = { interval, lastFed: { kind: 'daysAgo', text: '' } } as const;
    expect(readPlantForm({ ...values, fertilizer: invalid }).errors).toHaveProperty('fertilizer');
  });
});
