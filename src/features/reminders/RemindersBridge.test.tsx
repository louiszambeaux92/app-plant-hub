import { render } from '@testing-library/react-native';
import { router } from 'expo-router';

import { RemindersBridge } from './RemindersBridge';
import { syncReminders } from './sync-reminders';

jest.mock('@/db/client', () => ({ db: {} }));
jest.mock('expo-sqlite', () => ({ addDatabaseChangeListener: () => ({ remove: jest.fn() }) }));
jest.mock('./sync-reminders', () => ({ syncReminders: jest.fn().mockResolvedValue(undefined) }));

let mockResponse: unknown = null;
jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'default',
  useLastNotificationResponse: () => mockResponse,
}));
let mockNavigationKey: string | undefined;
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn() },
  useRootNavigationState: () => ({ key: mockNavigationKey }),
}));

const tap = (id: string, kind: string, actionIdentifier = 'default') => ({
  actionIdentifier,
  notification: { request: { identifier: id, content: { data: { kind } } } },
});

beforeEach(() => {
  jest.clearAllMocks();
  mockResponse = null;
  mockNavigationKey = 'root';
});

it('synchronise les rappels à l’ouverture', async () => {
  await render(<RemindersBridge />);
  expect(syncReminders).toHaveBeenCalledTimes(1);
});

it('ouvre la tournée quand on appuie sur une notification de tournée', async () => {
  mockResponse = tap('n1', 'round');
  await render(<RemindersBridge />);
  expect(router.navigate).toHaveBeenCalledWith({ pathname: '/', params: { tournee: '1' } });
});

it('attend que la navigation soit prête, puis ne rejoue pas le même appui', async () => {
  mockResponse = tap('n2', 'round');
  mockNavigationKey = undefined;
  const view = await render(<RemindersBridge />);
  expect(router.navigate).not.toHaveBeenCalled();
  mockNavigationKey = 'root';
  await view.rerender(<RemindersBridge />);
  expect(router.navigate).toHaveBeenCalledTimes(1);
  await view.rerender(<RemindersBridge />);
  expect(router.navigate).toHaveBeenCalledTimes(1);
});

it('n’ouvre pas de tournée pour le rappel générique', async () => {
  mockResponse = tap('n3', 'generic');
  await render(<RemindersBridge />);
  expect(router.navigate).not.toHaveBeenCalled();
});
