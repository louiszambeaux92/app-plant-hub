import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { BackupError } from '@/domain/backup';

import { BackupSection } from './BackupSection';
import { importArchive, pickArchive } from './import-collection';
import { resetCollection } from './reset-collection';

jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());
jest.mock('./export-collection', () => ({ exportCollection: jest.fn() }));
jest.mock('./import-collection', () => ({ importArchive: jest.fn(), pickArchive: jest.fn() }));
jest.mock('./reset-collection', () => ({ resetCollection: jest.fn() }));
jest.mock('./last-export', () => ({ readLastExport: () => null }));

const archive = {
  data: { exportedAt: '2027-01-01T10:00:00.000Z', plants: [] },
  photos: new Map(),
} as unknown as NonNullable<Awaited<ReturnType<typeof pickArchive>>>;

/** Répond à la confirmation avec le bouton demandé. */
const answer = (label: string) =>
  jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
    buttons?.find((button) => button.text === label)?.onPress?.();
  });

beforeEach(() => jest.clearAllMocks());

it('n’importe qu’après la confirmation', async () => {
  jest.mocked(pickArchive).mockResolvedValue(archive);
  answer('Annuler');
  await render(<BackupSection />);
  await fireEvent.press(screen.getByText('Importer des plantes'));
  expect(importArchive).not.toHaveBeenCalled();

  answer('Remplacer');
  await fireEvent.press(screen.getByText('Importer des plantes'));
  expect(await screen.findByText('Import terminé.')).toBeTruthy();
  expect(importArchive).toHaveBeenCalledTimes(1);
});

it('affiche pourquoi un fichier est refusé', async () => {
  jest.mocked(pickArchive).mockRejectedValue(new BackupError('Fichier refusé.'));
  await render(<BackupSection />);
  await fireEvent.press(screen.getByText('Importer des plantes'));
  expect(await screen.findByText('Fichier refusé.')).toBeTruthy();
});

it('montre le détail technique d’une erreur imprévue', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.mocked(pickArchive).mockRejectedValue(new Error('Missing READ permission'));
  await render(<BackupSection />);
  await fireEvent.press(screen.getByText('Importer des plantes'));
  expect(await screen.findByText(/Détail technique : Missing READ permission/)).toBeTruthy();
});

it('ne réinitialise qu’après la confirmation', async () => {
  const alert = answer('Annuler');
  await render(<BackupSection />);
  await fireEvent.press(screen.getByText('Réinitialiser la collection'));
  expect(alert.mock.calls[0][0]).toBe('Tout supprimer ?');
  expect(resetCollection).not.toHaveBeenCalled();

  answer('Tout supprimer');
  await fireEvent.press(screen.getByText('Réinitialiser la collection'));
  expect(await screen.findByText('La collection a été réinitialisée.')).toBeTruthy();
  expect(resetCollection).toHaveBeenCalledTimes(1);
});

it('garde la collection si la réinitialisation échoue', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.mocked(resetCollection).mockImplementationOnce(() => {
    throw new Error('verrouillée');
  });
  answer('Tout supprimer');
  await render(<BackupSection />);
  await fireEvent.press(screen.getByText('Réinitialiser la collection'));
  expect(await screen.findByText(/La réinitialisation a échoué/)).toBeTruthy();
});
