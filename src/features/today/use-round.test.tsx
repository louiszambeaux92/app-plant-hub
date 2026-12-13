import { act, renderHook } from '@testing-library/react-native';

import { listHistory } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { createPlant, getPlant } from '@/db/plant-repository';
import { toDay } from '@/domain/dates';

import { useRound } from './use-round';

jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());

it('deux appuis avant le rendu suivant s’annulent au lieu d’arroser deux fois', async () => {
  const id = createPlant(
    db,
    context,
    { name: 'Monstera', roomId: null, intervalDays: 14, lastWateredDaysAgo: null },
    toDay(new Date()),
  );
  const plant = getPlant(db, id);
  if (!plant) throw new Error('Plante absente');
  const { result } = await renderHook(() => useRound());

  await act(() => {
    result.current.start([{ roomId: null, plantIds: [id] }]);
  });
  await act(() => {
    // Même rendu : le second appui voit la marque du premier grâce à la ref.
    result.current.toggle(plant, 'watered');
    result.current.toggle(plant, 'watered');
  });
  expect(listHistory(db, id)).toEqual([]);
  expect(result.current.marks.size).toBe(0);
});
