import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { notificationsAllowed, requestNotificationsPermission } from './notifications';
import { readReminderSettings, saveReminderSettings } from './reminder-settings';
import { RemindersSection } from './RemindersSection';
import { syncReminders } from './sync-reminders';

jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
jest.mock('./notifications', () => ({
  notificationsAllowed: jest.fn(),
  requestNotificationsPermission: jest.fn(),
}));
jest.mock('./reminder-settings', () => ({
  readReminderSettings: jest.fn(),
  saveReminderSettings: jest.fn(),
}));
jest.mock('./sync-reminders', () => ({ syncReminders: jest.fn() }));

const settings = (changes = {}) => ({ enabled: false, hour: 9, minute: 0, ...changes });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(readReminderSettings).mockReturnValue(settings());
  jest.mocked(notificationsAllowed).mockResolvedValue(true);
  jest.mocked(syncReminders).mockResolvedValue();
});

const toggle = () => screen.getByRole('switch', { name: 'Rappels' });

it('demande la permission en activant, puis enregistre et planifie', async () => {
  jest.mocked(requestNotificationsPermission).mockResolvedValue(true);
  await render(<RemindersSection />);
  expect(screen.queryByText('À quelle heure ?')).toBeNull();
  await fireEvent(toggle(), 'valueChange', true);
  expect(saveReminderSettings).toHaveBeenCalledWith(settings({ enabled: true }));
  expect(syncReminders).toHaveBeenCalled();
  expect(await screen.findByText('À quelle heure ?')).toBeTruthy();
});

it('reste désactivé et explique quand la permission est refusée', async () => {
  jest.mocked(requestNotificationsPermission).mockResolvedValue(false);
  await render(<RemindersSection />);
  await fireEvent(toggle(), 'valueChange', true);
  expect(saveReminderSettings).not.toHaveBeenCalled();
  expect(await screen.findByText(/Les notifications sont bloquées/)).toBeTruthy();
  const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  await fireEvent.press(screen.getByText('Ouvrir les réglages'));
  expect(open).toHaveBeenCalled();
});

it('change l’heure avec les pastilles', async () => {
  jest.mocked(readReminderSettings).mockReturnValue(settings({ enabled: true }));
  await render(<RemindersSection />);
  await fireEvent.press(screen.getByText('18 h'));
  expect(saveReminderSettings).toHaveBeenCalledWith(settings({ enabled: true, hour: 18 }));
  expect(syncReminders).toHaveBeenCalled();
});

it('règle une autre heure avec les boutons plus et moins', async () => {
  jest.mocked(readReminderSettings).mockReturnValue(settings({ enabled: true }));
  await render(<RemindersSection />);
  await fireEvent.press(screen.getByText('Autre heure…'));
  await fireEvent.press(screen.getByRole('button', { name: 'Heure moins' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Minutes plus' }));
  expect(saveReminderSettings).toHaveBeenLastCalledWith(
    settings({ enabled: true, hour: 8, minute: 5 }),
  );
});

it('désactive : enregistre et annule les rappels', async () => {
  jest.mocked(readReminderSettings).mockReturnValue(settings({ enabled: true }));
  await render(<RemindersSection />);
  await fireEvent(toggle(), 'valueChange', false);
  expect(saveReminderSettings).toHaveBeenCalledWith(settings());
  expect(syncReminders).toHaveBeenCalled();
});

it('signale des notifications bloquées depuis Android alors que le rappel est activé', async () => {
  jest.mocked(readReminderSettings).mockReturnValue(settings({ enabled: true }));
  jest.mocked(notificationsAllowed).mockResolvedValue(false);
  await render(<RemindersSection />);
  expect(await screen.findByText(/Les notifications sont bloquées/)).toBeTruthy();
});

it('explique quand l’activation échoue, sans bloquer l’écran', async () => {
  jest.mocked(requestNotificationsPermission).mockRejectedValue(new Error('natif'));
  await render(<RemindersSection />);
  await fireEvent(toggle(), 'valueChange', true);
  expect(await screen.findByText(/n’ont pas pu être activés/)).toBeTruthy();
  expect(saveReminderSettings).not.toHaveBeenCalled();
});
