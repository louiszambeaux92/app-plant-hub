import { render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/index';

it('affiche l’accueil', async () => {
  await render(<HomeScreen />);
  expect(screen.getByText('Coucou, les plantes !')).toBeTruthy();
});
