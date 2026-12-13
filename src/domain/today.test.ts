import { groupDueByRoom, isDue, nextUpcomingDue, type DueCandidate } from './today';

const today = '2027-01-10';
const plant = (name: string, roomId: string | null, nextDue: string | null): DueCandidate => ({
  name,
  roomId,
  nextDue,
});

describe('isDue', () => {
  it('compte aujourd’hui et les jours passés, pas demain ni l’absence de rappel', () => {
    expect(isDue('2027-01-10', today)).toBe(true);
    expect(isDue('2026-12-31', today)).toBe(true);
    expect(isDue('2027-01-11', today)).toBe(false);
    expect(isDue(null, today)).toBe(false);
  });
});

describe('groupDueByRoom', () => {
  it('suit l’ordre des pièces, « sans pièce » en dernier, et omet les pièces sans plante à voir', () => {
    const groups = groupDueByRoom(
      [
        plant('Pothos', null, today),
        plant('Hoya', 'chambre', today),
        plant('Ficus', 'bureau', '2027-01-15'),
        plant('Monstera', 'salon', today),
      ],
      ['salon', 'bureau', 'chambre'],
      today,
    );
    expect(groups.map((group) => group.roomId)).toEqual(['salon', 'chambre', null]);
  });

  it('met l’échéance la plus ancienne en tête, puis trie par nom sans tenir compte des accents', () => {
    const [salon] = groupDueByRoom(
      [
        plant('Monstera', 'salon', today),
        plant('Érable', 'salon', today),
        plant('Calathea', 'salon', '2027-01-07'),
        plant('Alocasia', 'salon', today),
      ],
      ['salon'],
      today,
    );
    expect(salon.plants.map((p) => p.name)).toEqual(['Calathea', 'Alocasia', 'Érable', 'Monstera']);
  });

  it('range une plante d’une pièce inconnue avec « sans pièce »', () => {
    const groups = groupDueByRoom([plant('Hoya', 'disparue', today)], ['salon'], today);
    expect(groups).toEqual([{ roomId: null, plants: [plant('Hoya', 'disparue', today)] }]);
  });

  it('ne renvoie rien quand tout est à jour', () => {
    expect(groupDueByRoom([plant('Ficus', 'salon', '2027-01-11')], ['salon'], today)).toEqual([]);
  });
});

describe('nextUpcomingDue', () => {
  it('renvoie la prochaine échéance après aujourd’hui', () => {
    const plants = [
      plant('A', null, '2027-01-20'),
      plant('B', null, today),
      plant('C', null, '2027-01-12'),
      plant('D', null, null),
    ];
    expect(nextUpcomingDue(plants, today)).toBe('2027-01-12');
  });

  it('renvoie null sans échéance à venir', () => {
    expect(nextUpcomingDue([plant('A', null, null), plant('B', null, today)], today)).toBeNull();
  });
});
