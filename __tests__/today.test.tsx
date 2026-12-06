import { render, screen } from '@testing-library/react-native';

import TodayScreen from '@/app/(tabs)/index';

it('affiche l’écran Aujourd’hui', async () => {
  await render(<TodayScreen />);
  expect(screen.getByText('Aujourd’hui')).toBeTruthy();
});
