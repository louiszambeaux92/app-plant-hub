import { act, render, screen } from '@testing-library/react-native';

import PlantScreen from '@/app/plants/[id]';

// Écran testé ici : tout fichier de src/app devient une route.
jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
jest.mock('expo-router', () => ({
  router: { canGoBack: () => false, back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'inconnue' }),
  Link: ({ children }: { children: unknown }) => children,
}));

it('affiche « Plante introuvable » pour un identifiant inconnu (lien profond)', async () => {
  await render(<PlantScreen />);
  // Laisse passer la relecture différée de useDatabaseQuery.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(screen.getByText('Plante introuvable')).toBeTruthy();
  expect(screen.getByText('Cette plante a été supprimée.')).toBeTruthy();
});
