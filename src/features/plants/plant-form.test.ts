import {
  emptyPlantForm,
  intervalChoiceOf,
  intervalDaysOf,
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
      plant: { name: 'Monstera', roomId: 'r1', intervalDays: 14, firstCheck: 'seen' },
    });
  });

  it('signale un nom vide et une durée invalide', () => {
    const result = readPlantForm({ ...values, name: ' ', interval: { kind: 'custom', text: '0' } });
    expect(result.plant).toBeUndefined();
    expect(Object.keys(result.errors ?? {})).toEqual(['name', 'interval']);
  });
});
