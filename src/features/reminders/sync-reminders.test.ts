import { createPlant } from '@/db/plant-repository';
import { createRoom } from '@/db/room-repository';
import { createTestDatabase } from '@/db/test-database';

import { cancelReminders, notificationsAllowed, replaceReminders } from './notifications';
import { readReminderSettings } from './reminder-settings';
import { syncReminders } from './sync-reminders';

jest.mock('./notifications', () => ({
  notificationsAllowed: jest.fn(),
  replaceReminders: jest.fn(),
  cancelReminders: jest.fn(),
}));
jest.mock('./reminder-settings', () => ({ readReminderSettings: jest.fn() }));

const now = new Date(2027, 0, 10, 8, 0);

function setup() {
  const { db, context } = createTestDatabase();
  const salon = createRoom(db, context, 'Salon');
  const plant = { roomId: salon, intervalDays: 3, lastWateredDaysAgo: 5 };
  createPlant(db, context, { ...plant, name: 'Ficus' }, '2027-01-10');
  return db;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(notificationsAllowed).mockResolvedValue(true);
  jest.mocked(readReminderSettings).mockReturnValue({ enabled: true, hour: 9, minute: 0 });
});

it('planifie les rappels d’après les plantes à voir', async () => {
  await syncReminders(setup(), now);
  const planned = jest.mocked(replaceReminders).mock.calls[0][0];
  expect(planned[0]).toMatchObject({
    day: '2027-01-10',
    hour: 9,
    body: 'Une plante vous attend : Salon.',
    kind: 'round',
  });
  expect(cancelReminders).not.toHaveBeenCalled();
});

it('annule tout quand les rappels sont désactivés', async () => {
  jest.mocked(readReminderSettings).mockReturnValue({ enabled: false, hour: 9, minute: 0 });
  await syncReminders(setup(), now);
  expect(cancelReminders).toHaveBeenCalled();
  expect(replaceReminders).not.toHaveBeenCalled();
});

it('annule tout quand la permission a été retirée', async () => {
  jest.mocked(notificationsAllowed).mockResolvedValue(false);
  await syncReminders(setup(), now);
  expect(cancelReminders).toHaveBeenCalled();
  expect(replaceReminders).not.toHaveBeenCalled();
});

it('ne planifie jamais deux synchronisations en même temps', async () => {
  const running = { count: 0, max: 0 };
  jest.mocked(replaceReminders).mockImplementation(async () => {
    running.max = Math.max(running.max, ++running.count);
    await new Promise((resolve) => setTimeout(resolve, 5));
    running.count--;
  });
  const db = setup();
  await Promise.all([syncReminders(db, now), syncReminders(db, now), syncReminders(db, now)]);
  expect(replaceReminders).toHaveBeenCalledTimes(3);
  expect(running.max).toBe(1);
});

it('continue après une synchronisation qui échoue', async () => {
  jest.mocked(replaceReminders).mockRejectedValueOnce(new Error('échec'));
  const db = setup();
  await expect(syncReminders(db, now)).rejects.toThrow('échec');
  await expect(syncReminders(db, now)).resolves.toBeUndefined();
});
