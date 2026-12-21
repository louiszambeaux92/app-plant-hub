import {
  formatReminderTime,
  isPresetTime,
  planReminders,
  reminderBody,
  shiftReminderTime,
  type ReminderRoom,
} from './reminders';

const rooms: ReminderRoom[] = [
  { id: 'salon', name: 'Salon' },
  { id: 'chambre', name: 'Chambre' },
];
const nine = { hour: 9, minute: 0 };
const plant = (name: string, roomId: string | null, nextDue: string | null) => ({
  name,
  roomId,
  nextDue,
});
const bodies = (planned: { day: string; body: string }[]) =>
  planned.map((reminder) => [reminder.day, reminder.body]);

describe('reminderBody', () => {
  it('accorde le singulier et le pluriel', () => {
    expect(reminderBody([{ name: 'Salon', count: 1 }])).toBe('Une plante vous attend : Salon.');
    expect(reminderBody([{ name: 'Salon', count: 5 }])).toBe('5 plantes vous attendent : Salon.');
  });

  it('liste jusqu’à trois pièces avec leur nombre', () => {
    expect(
      reminderBody([
        { name: 'Salon', count: 8 },
        { name: 'Chambre', count: 4 },
      ]),
    ).toBe('12 plantes vous attendent : Salon (8), Chambre (4).');
  });

  it('résume les pièces au-delà de trois', () => {
    expect(
      reminderBody([
        { name: 'Salon', count: 8 },
        { name: 'Chambre', count: 4 },
        { name: 'Cuisine', count: 5 },
        { name: 'Bureau', count: 3 },
      ]),
    ).toBe('20 plantes vous attendent : Salon (8), Chambre (4) et 2 autres pièces.');
  });
});

describe('planReminders', () => {
  it('ne planifie rien d’autre que le rappel générique quand aucune plante n’est à voir', () => {
    const planned = planReminders(
      [plant('Ficus', 'salon', '2027-02-20')],
      rooms,
      '2027-01-10',
      0,
      nine,
    );
    // Le Ficus est à voir le 20 février : au-delà de l'horizon.
    expect(planned.map((reminder) => reminder.kind)).toEqual(['generic']);
    expect(planned[0].day).toBe('2027-01-24');
  });

  it('compte une plante en retard chaque jour tant qu’elle n’est pas notée', () => {
    const planned = planReminders(
      [plant('Ficus', 'salon', '2027-01-08')],
      rooms,
      '2027-01-10',
      0,
      nine,
    );
    const rounds = planned.filter((reminder) => reminder.kind === 'round');
    expect(rounds).toHaveLength(14);
    expect(rounds[0]).toMatchObject({ day: '2027-01-10', hour: 9, minute: 0 });
    expect(rounds[0].body).toBe('Une plante vous attend : Salon.');
  });

  it('commence le jour de l’échéance et regroupe par pièce, sans pièce en dernier', () => {
    const planned = planReminders(
      [
        plant('Ficus', 'salon', '2027-01-12'),
        plant('Cactus', null, '2027-01-12'),
        plant('Pothos', 'chambre', '2027-01-13'),
      ],
      rooms,
      '2027-01-10',
      0,
      nine,
    );
    expect(bodies(planned).slice(0, 3)).toEqual([
      ['2027-01-12', '2 plantes vous attendent : Salon (1), Sans pièce (1).'],
      ['2027-01-13', '3 plantes vous attendent : Salon (1), Chambre (1), Sans pièce (1).'],
      ['2027-01-14', '3 plantes vous attendent : Salon (1), Chambre (1), Sans pièce (1).'],
    ]);
  });

  it('saute aujourd’hui quand l’heure du rappel est passée', () => {
    const due = [plant('Ficus', 'salon', '2027-01-10')];
    const before = planReminders(due, rooms, '2027-01-10', 8 * 60 + 59, nine);
    const after = planReminders(due, rooms, '2027-01-10', 9 * 60, nine);
    expect(before[0].day).toBe('2027-01-10');
    expect(after[0].day).toBe('2027-01-11');
  });

  it('ignore une plante sans rappel et une pièce supprimée compte comme sans pièce', () => {
    const planned = planReminders(
      [plant('Cactus', 'salon', null), plant('Orphelin', 'disparue', '2027-01-10')],
      rooms,
      '2027-01-10',
      0,
      nine,
    );
    expect(planned[0].body).toBe('Une plante vous attend : Sans pièce.');
  });

  it('garde l’heure choisie et termine par le texte générique', () => {
    const planned = planReminders([], rooms, '2027-01-10', 0, { hour: 18, minute: 30 });
    expect(planned).toEqual([
      {
        day: '2027-01-24',
        hour: 18,
        minute: 30,
        title: 'Coucou, les plantes !',
        body: 'Vos plantes ont besoin d’attention : ouvrez Canopals !',
        kind: 'generic',
      },
    ]);
  });
});

describe('heure du rappel', () => {
  it('s’écrit simplement', () => {
    expect(formatReminderTime({ hour: 9, minute: 0 })).toBe('9 h');
    expect(formatReminderTime({ hour: 7, minute: 5 })).toBe('7 h 05');
  });

  it('reconnaît les heures proposées', () => {
    expect(isPresetTime({ hour: 18, minute: 0 })).toBe(true);
    expect(isPresetTime({ hour: 18, minute: 30 })).toBe(false);
    expect(isPresetTime({ hour: 7, minute: 0 })).toBe(false);
  });

  it('se décale sans sortir de la journée', () => {
    expect(shiftReminderTime({ hour: 9, minute: 0 }, 60)).toEqual({ hour: 10, minute: 0 });
    expect(shiftReminderTime({ hour: 23, minute: 55 }, 10)).toEqual({ hour: 0, minute: 5 });
    expect(shiftReminderTime({ hour: 0, minute: 0 }, -5)).toEqual({ hour: 23, minute: 55 });
  });
});
