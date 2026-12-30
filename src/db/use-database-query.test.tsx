import { act, render, screen } from '@testing-library/react-native';
import { getTableName } from 'drizzle-orm';
import { Text } from 'react-native';

import { plants, rooms } from './schema';
import { useDatabaseQuery } from './use-database-query';

const mockListeners = new Set<(event: { tableName: string }) => void>();
/** Joué à l’abonnement, pour placer une écriture à cet instant précis. */
let mockOnSubscribe: (() => void) | undefined;
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: { tableName: string }) => void) => {
    mockListeners.add(listener);
    mockOnSubscribe?.();
    return { remove: () => mockListeners.delete(listener) };
  },
}));

/** Signale des écritures, puis laisse passer la relecture différée. */
async function notify(...tableNames: string[]) {
  await act(async () => {
    tableNames.forEach((tableName) => mockListeners.forEach((listener) => listener({ tableName })));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

let reads = 0;
let value = 'a';
const read = (param = '') => {
  reads += 1;
  return `${value}${param}`;
};

function Probe({ param }: { param: string }) {
  const data = useDatabaseQuery(() => read(param), [plants], [param]);
  return <Text>{data}</Text>;
}

beforeEach(() => {
  reads = 0;
  value = 'a';
  mockListeners.clear();
  mockOnSubscribe = undefined;
});

it('relit une seule fois pour plusieurs lignes d’une table observée', async () => {
  await render(<Probe param="" />);
  await notify();
  reads = 0;
  value = 'b';
  await notify('plants', 'plants', 'plants');
  expect(screen.getByText('b')).toBeTruthy();
  expect(reads).toBe(1);
});

it('ignore les tables non observées', async () => {
  await render(<Probe param="" />);
  await notify();
  value = 'b';
  await notify(getTableName(rooms));
  expect(screen.getByText('a')).toBeTruthy();
});

it('voit une écriture faite entre le premier rendu et l’abonnement', async () => {
  // Aucun signal reçu : seule la relecture qui suit l'abonnement peut la voir.
  // Écrire après `render` serait instable : la relecture différée peut déjà être passée.
  mockOnSubscribe = () => {
    value = 'b';
  };
  await render(<Probe param="" />);
  await notify();
  expect(screen.getByText('b')).toBeTruthy();
});

it('relit quand les paramètres changent', async () => {
  const { rerender } = await render(<Probe param="1" />);
  await rerender(<Probe param="2" />);
  await notify();
  expect(screen.getByText('a2')).toBeTruthy();
});

it('se désabonne et annule la relecture prévue au démontage', async () => {
  const { unmount } = await render(<Probe param="" />);
  await notify();
  await act(async () => mockListeners.forEach((listener) => listener({ tableName: 'plants' })));
  reads = 0;
  await unmount();
  await notify();
  expect(mockListeners.size).toBe(0);
  expect(reads).toBe(0);
});
