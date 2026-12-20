import { clearSeries, readSeries, saveSeries } from './series-store';

let mockContent: string | null = null;
jest.mock('expo-file-system', () => ({
  Paths: { document: 'file:///document' },
  File: jest.fn(() => ({
    get exists() {
      return mockContent !== null;
    },
    write: (text: string) => {
      mockContent = text;
    },
    textSync: () => mockContent,
    delete: () => {
      mockContent = null;
    },
  })),
}));

const series = { roomId: null, intervalDays: 14, plantIds: ['a'] };

it('retrouve la série enregistrée jusqu’à ce qu’elle soit effacée', () => {
  expect(readSeries()).toBeNull();
  saveSeries(series);
  expect(readSeries()).toEqual(series);
  clearSeries();
  expect(readSeries()).toBeNull();
});

it('ignore un fichier illisible', () => {
  mockContent = '{"plantIds": 3';
  expect(readSeries()).toBeNull();
  mockContent = '{"plantIds": 3}';
  expect(readSeries()).toBeNull();
  mockContent = JSON.stringify({ ...series, intervalDays: 0 });
  expect(readSeries()).toBeNull();
});
