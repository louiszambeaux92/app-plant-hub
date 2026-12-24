import { act, renderHook } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

import { useSelection } from './use-selection';

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));

it('n’écoute plus le bouton retour quand la plante choisie est supprimée', async () => {
  const remove = jest.fn();
  const listen = jest.spyOn(BackHandler, 'addEventListener').mockReturnValue({ remove });
  const { result, rerender } = await renderHook(
    (plants: { id: string }[]) => useSelection(plants),
    { initialProps: [{ id: 'a' }, { id: 'b' }] },
  );

  await act(() => result.current.toggle('a'));
  expect(result.current.active).toBe(true);
  expect(listen).toHaveBeenCalledTimes(1);

  await rerender([{ id: 'b' }]);
  expect(result.current.active).toBe(false);
  expect(result.current.selectedIds).toEqual([]);
  expect(remove).toHaveBeenCalledTimes(1);
});
