import * as Notifications from 'expo-notifications';

import { replaceReminders, requestNotificationsPermission } from './notifications';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
}));

const reminder = {
  day: '2027-01-10',
  hour: 9,
  minute: 30,
  title: 'Coucou',
  body: 'Une plante vous attend : Salon.',
  kind: 'round' as const,
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(Notifications.setNotificationChannelAsync).mockReset();
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted: false } as never);
  jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue({ granted: true } as never);
});

it('réessaie le canal avec le seul nom quand la création complète échoue', async () => {
  jest
    .mocked(Notifications.setNotificationChannelAsync)
    .mockRejectedValueOnce(new Error('NullPointerException'));
  await expect(requestNotificationsPermission()).resolves.toBe(true);
  expect(Notifications.setNotificationChannelAsync).toHaveBeenLastCalledWith('reminders', {
    name: 'Rappels des plantes',
  });
});

it('demande quand même la permission si le canal ne peut pas être créé', async () => {
  jest.mocked(Notifications.setNotificationChannelAsync).mockRejectedValue(new Error('échec'));
  await expect(requestNotificationsPermission()).resolves.toBe(true);
});

it('planifie à la date locale demandée, sans canal si celui-ci manque', async () => {
  jest.mocked(Notifications.setNotificationChannelAsync).mockRejectedValue(new Error('échec'));
  await replaceReminders([reminder]);
  const [{ trigger }] = jest.mocked(Notifications.scheduleNotificationAsync).mock.calls[0];
  expect(trigger).toEqual({ type: 'date', date: new Date(2027, 0, 10, 9, 30) });
});

it('planifie sur le canal des rappels quand il existe', async () => {
  await replaceReminders([reminder]);
  const [{ trigger }] = jest.mocked(Notifications.scheduleNotificationAsync).mock.calls[0];
  expect(trigger).toMatchObject({ channelId: 'reminders' });
});
