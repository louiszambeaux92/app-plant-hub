import { act, renderHook } from '@testing-library/react-native';

import { listHistory, recordAction } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { createPlant, getPlant } from '@/db/plant-repository';
import { toDay } from '@/domain/dates';
import { notifyCollectionReplaced } from '@/features/backup/collection-replaced';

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
    result.current.start([{ roomId: null, plantIds: [id], waterIds: [id], careIds: [] }]);
  });
  await act(() => {
    // Même rendu : le second appui voit la marque du premier grâce à la ref.
    result.current.toggle(plant, 'watered');
    result.current.toggle(plant, 'watered');
  });
  expect(listHistory(db, id)).toEqual([]);
  expect(result.current.marks.size).toBe(0);
});

it('garde la marque si une autre action a suivi entre-temps', async () => {
  const today = toDay(new Date());
  const id = createPlant(
    db,
    context,
    { name: 'Pothos', roomId: null, intervalDays: 7, lastWateredDaysAgo: null },
    today,
  );
  const plant = getPlant(db, id);
  if (!plant?.wateringTaskId) throw new Error('Plante absente');
  const { result } = await renderHook(() => useRound());
  await act(() => {
    result.current.start([{ roomId: null, plantIds: [id], waterIds: [id], careIds: [] }]);
  });
  await act(() => {
    result.current.toggle(plant, 'watered');
  });
  // Arrosée de nouveau depuis la fiche, pendant la tournée.
  recordAction(db, context, plant.wateringTaskId, { type: 'watered' }, today);
  await act(() => {
    result.current.toggle(plant, 'watered');
  });
  expect(listHistory(db, id)).toHaveLength(2);
  expect(result.current.marks.get(id)?.kind).toBe('watered');
});

it('se ferme quand la collection est remplacée par un import', async () => {
  const { result } = await renderHook(() => useRound());
  await act(() => {
    result.current.start([{ roomId: null, plantIds: [], waterIds: [], careIds: [] }]);
  });
  await act(() => {
    notifyCollectionReplaced();
  });
  expect(result.current.groups).toBeNull();
  expect(result.current.marks.size).toBe(0);
});
