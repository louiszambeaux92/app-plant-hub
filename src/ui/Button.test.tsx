import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Button } from './Button';
import { colors } from './theme';

it('garde son fond quand Link (asChild) lui passe un style vide', async () => {
  // Link transmet « style: undefined » à son enfant : le bouton devenait blanc sur blanc.
  const linkProps = { style: undefined } as object;
  await render(<Button label="+ Ajouter" {...linkProps} />);
  const style = StyleSheet.flatten(screen.getByRole('button').props.style);
  expect(style.backgroundColor).toBe(colors.primary);
});

it('garde l’icône hors du nom du bouton', async () => {
  await render(<Button label="Ajouter la plante" icon="sprout" onPress={() => undefined} />);
  expect(screen.getByRole('button', { name: 'Ajouter la plante' })).toBeTruthy();
  expect(screen.getByTestId('icon-sprout', { includeHiddenElements: true })).toBeTruthy();
});
