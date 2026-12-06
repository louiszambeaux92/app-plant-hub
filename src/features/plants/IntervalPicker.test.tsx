import { fireEvent, render, screen } from '@testing-library/react-native';

import { IntervalPicker } from './IntervalPicker';

it('propose une autre durée à taper', async () => {
  const onChange = jest.fn();
  const { rerender } = await render(
    <IntervalPicker value={{ kind: 'preset', days: 14 }} onChange={onChange} />,
  );
  expect(screen.queryByLabelText('Nombre de jours')).toBeNull();

  await fireEvent.press(screen.getByText('Autre durée'));
  expect(onChange).toHaveBeenCalledWith({ kind: 'custom', text: '' });

  await rerender(<IntervalPicker value={{ kind: 'custom', text: '' }} onChange={onChange} />);
  await fireEvent.changeText(screen.getByLabelText('Nombre de jours'), '10');
  expect(onChange).toHaveBeenLastCalledWith({ kind: 'custom', text: '10' });
});

it('permet de n’avoir aucun rappel', async () => {
  const onChange = jest.fn();
  await render(<IntervalPicker value={{ kind: 'preset', days: 14 }} onChange={onChange} />);
  await fireEvent.press(screen.getByText('Aucun rappel'));
  expect(onChange).toHaveBeenCalledWith({ kind: 'none' });
});
