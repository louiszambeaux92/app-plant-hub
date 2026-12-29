import { BackupError, parseBackup, type BackupData } from './backup';

const valid: BackupData = {
  format: 1,
  exportedAt: '2027-01-01T10:00:00.000Z',
  rooms: [{ id: 'r', name: 'Salon', position: 0, updatedAt: 'x' }],
  customSpecies: [],
  plants: [
    {
      id: 'p',
      name: 'Monstera',
      roomId: 'r',
      speciesId: null,
      photoPath: 'photos/a-1.jpg',
      archivedAt: null,
      updatedAt: 'x',
    },
  ],
  tasks: [
    {
      id: 't',
      plantId: 'p',
      kind: 'watering',
      intervalDays: 14,
      nextDue: '2027-01-15',
      active: true,
      updatedAt: 'x',
    },
  ],
  infestations: [],
  events: [],
};

const parse = (changes: object) => () => parseBackup(JSON.stringify({ ...valid, ...changes }));
const plant = (changes: object) => parse({ plants: [{ ...valid.plants[0], ...changes }] });

describe('parseBackup', () => {
  it('relit un contenu valide, sans les champs inconnus', () => {
    expect(plant({ inconnu: 1 })()).toEqual(valid);
  });

  it('refuse un texte illisible ou sans la bonne structure', () => {
    expect(() => parseBackup('pas du JSON')).toThrow(BackupError);
    expect(() => parseBackup('[]')).toThrow(BackupError);
    expect(parse({ plants: undefined })).toThrow(BackupError);
    expect(plant({ name: 3 })).toThrow(BackupError);
    expect(parse({ exportedAt: 'hier' })).toThrow(BackupError);
  });

  it('refuse un format plus récent en le disant', () => {
    expect(parse({ format: 2 })).toThrow('version plus récente');
  });

  it('refuse un chemin de photo hors de photos/', () => {
    expect(plant({ photoPath: 'photos/../canopals.jpg' })).toThrow(BackupError);
    expect(plant({ photoPath: '../a.jpg' })).toThrow(BackupError);
  });

  it('refuse une date impossible ou un rythme démesuré', () => {
    expect(parse({ tasks: [{ ...valid.tasks[0], nextDue: '2027-02-31' }] })).toThrow(BackupError);
    expect(parse({ tasks: [{ ...valid.tasks[0], nextDue: '2027-99-99' }] })).toThrow(BackupError);
    expect(parse({ tasks: [{ ...valid.tasks[0], intervalDays: 1e12 }] })).toThrow(BackupError);
  });

  it('refuse un lien cassé ou un doublon', () => {
    expect(plant({ roomId: 'absente' })).toThrow(BackupError);
    expect(parse({ rooms: [valid.rooms[0], valid.rooms[0]] })).toThrow(BackupError);
    expect(parse({ tasks: [valid.tasks[0], { ...valid.tasks[0], id: 't2' }] })).toThrow(
      BackupError,
    );
  });

  it('refuse deux infestations ouvertes sur la même plante', () => {
    const open = {
      id: 'i1',
      plantId: 'p',
      pest: 'thrips',
      startedOn: '2027-01-01',
      closedOn: null,
      updatedAt: 'x',
    };
    const tasks = [...valid.tasks, { ...valid.tasks[0], id: 'care', kind: 'treatment' }];
    expect(parse({ tasks, infestations: [open, { ...open, id: 'i2' }] })).toThrow(BackupError);
    const closed = { ...open, id: 'i2', closedOn: '2027-01-02' };
    expect(parse({ tasks, infestations: [open, closed] })).not.toThrow();
    // Sans tâche de soin, ou sans nom de nuisible.
    expect(parse({ infestations: [open] })).toThrow(BackupError);
    expect(parse({ tasks, infestations: [{ ...open, pest: ' ' }] })).toThrow(BackupError);
  });
});
