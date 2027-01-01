import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { context, db } from '@/db/client';
import { createRoom, deleteRoom } from '@/db/room-repository';

import { emptyPlantForm } from './plant-form';
import { PlantForm } from './PlantForm';

// Les marges de l'écran viennent d'ordinaire d'Expo Router.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
// Base en mémoire à la place de celle du téléphone.
jest.mock('@/db/client', () => jest.requireActual('@/db/test-database').createTestDatabase());

const mockListeners = new Set<(event: { tableName: string }) => void>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: { tableName: string }) => void) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));

async function renderForm(initialValues = emptyPlantForm) {
  const onSubmit = jest.fn();
  await render(
    <PlantForm
      initialValues={initialValues}
      submitLabel="Ajouter"
      askLastWatered
      onSubmit={onSubmit}
    />,
  );
  return onSubmit;
}

it('désactive le bouton tant que le nom est vide', async () => {
  const onSubmit = await renderForm();
  expect(screen.getByText('Nom (obligatoire)')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Ajouter' })).toBeDisabled();
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(onSubmit).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText('Nom'), 'Monstera');
  expect(screen.getByRole('button', { name: 'Ajouter' })).toBeEnabled();
  await fireEvent.changeText(screen.getByLabelText('Nom'), '   ');
  expect(screen.getByRole('button', { name: 'Ajouter' })).toBeDisabled();
});

it('désactive le bouton et explique un rythme personnalisé invalide', async () => {
  const onSubmit = await renderForm({ ...emptyPlantForm, name: 'Monstera' });
  await fireEvent.press(screen.getByText('Autre durée'));
  // Champ encore vide : désactivé, sans reproche.
  expect(screen.getByRole('button', { name: 'Ajouter' })).toBeDisabled();
  expect(screen.queryByText('Indiquez un nombre de jours entre 1 et 365.')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Nombre de jours'), '0');
  expect(screen.getByText('Indiquez un nombre de jours entre 1 et 365.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Ajouter' })).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Nombre de jours'), '10');
  expect(screen.getByRole('button', { name: 'Ajouter' })).toBeEnabled();
  expect(onSubmit).not.toHaveBeenCalled();
});

it('n’envoie qu’une fois malgré un double appui', async () => {
  const onSubmit = await renderForm();
  await fireEvent.changeText(screen.getByLabelText('Nom'), 'Monstera');
  await fireEvent.press(screen.getByText('Ajouter'));
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(onSubmit).toHaveBeenCalledWith(
    {
      name: 'Monstera',
      roomId: null,
      speciesId: null,
      intervalDays: 14,
      lastWateredDaysAgo: 0,
    },
    { kind: 'unchanged' },
  );
});

it('envoie le dernier arrosage saisi et annonce le premier rappel', async () => {
  const onSubmit = await renderForm({ ...emptyPlantForm, name: 'Monstera' });
  expect(screen.getByText('Premier rappel dans 14 jours.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Il y a…'));
  await fireEvent.changeText(screen.getByLabelText('Arrosée il y a combien de jours'), '5');
  expect(screen.getByText('Premier rappel dans 9 jours.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ lastWateredDaysAgo: 5 }),
    expect.anything(),
  );
});

it('rend la plante à voir aujourd’hui si le dernier arrosage est inconnu', async () => {
  const onSubmit = await renderForm({ ...emptyPlantForm, name: 'Monstera' });
  await fireEvent.press(screen.getByText('Je ne sais pas'));
  expect(screen.getByText('La plante sera à vérifier dès aujourd’hui.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ lastWateredDaysAgo: null }),
    expect.anything(),
  );
});

it('range la plante sans pièce si la pièce choisie a été supprimée entre-temps', async () => {
  const roomId = createRoom(db, context, 'Véranda');
  const onSubmit = await renderForm({ ...emptyPlantForm, name: 'Monstera', roomId });
  deleteRoom(db, context, roomId, null);
  await act(async () => {
    mockListeners.forEach((listener) => listener({ tableName: 'rooms' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ roomId: null }),
    expect.anything(),
  );
});

it('se déverrouille si l’enregistrement échoue', async () => {
  const onSubmit = jest
    .fn()
    .mockImplementationOnce(() => {
      throw new Error('disque plein');
    })
    .mockImplementationOnce(() => undefined);
  await render(
    <PlantForm
      initialValues={{ ...emptyPlantForm, name: 'Monstera' }}
      submitLabel="Ajouter"
      askLastWatered
      onSubmit={onSubmit}
    />,
  );
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(await screen.findByText('L’enregistrement a échoué. Réessayez.')).toBeTruthy();
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(onSubmit).toHaveBeenCalledTimes(2);
  expect(screen.queryByText('L’enregistrement a échoué. Réessayez.')).toBeNull();
});

it('choisit une espèce sans toucher au nom, puis l’efface', async () => {
  const onSubmit = await renderForm({ ...emptyPlantForm, name: 'Kiki' });
  await fireEvent.press(screen.getByLabelText(/^Espèce/));
  await fireEvent.changeText(screen.getByLabelText('Rechercher une espèce'), 'monstera');
  await fireEvent.press(screen.getByText('Monstera'));
  expect(screen.getByLabelText('Nom').props.value).toBe('Kiki');
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'Kiki', speciesId: 'monstera-deliciosa' }),
    expect.anything(),
  );
});

it('ajoute une espèce personnelle quand la recherche ne trouve rien', async () => {
  const onSubmit = await renderForm({ ...emptyPlantForm, name: 'Kiki' });
  await fireEvent.press(screen.getByLabelText(/^Espèce/));
  await fireEvent.changeText(screen.getByLabelText('Rechercher une espèce'), 'Hoya zzzlinearis');
  await fireEvent.press(screen.getByText('Ajouter « Hoya zzzlinearis » à mes espèces'));
  // La base prévient l'écran, qui relit mes espèces.
  await act(async () => {
    mockListeners.forEach((listener) => listener({ tableName: 'custom_species' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(screen.getByText('Hoya zzzlinearis')).toBeTruthy();
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ speciesId: expect.any(String) }),
    expect.anything(),
  );
});

it('efface l’espèce avec « Aucune espèce »', async () => {
  const onSubmit = await renderForm({
    ...emptyPlantForm,
    name: 'Kiki',
    speciesId: 'monstera-deliciosa',
  });
  await fireEvent.press(screen.getByLabelText(/^Espèce/));
  await fireEvent.press(screen.getByText('Aucune espèce'));
  await fireEvent.press(screen.getByText('Ajouter'));
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ speciesId: null }),
    expect.anything(),
  );
});

/** Le nom latin désigne une seule espèce du catalogue. */
const pickSpecies = async (latin: string) => {
  await fireEvent.press(screen.getByLabelText(/^Espèce/));
  await fireEvent.changeText(screen.getByLabelText('Rechercher une espèce'), latin);
  await fireEvent.press(screen.getAllByText(latin)[0]);
};

it('pré-remplit le nom avec l’espèce, sans écraser un nom saisi', async () => {
  await renderForm();
  const nameField = () => screen.getByLabelText('Nom');

  await pickSpecies('Monstera deliciosa');
  const first = nameField().props.value;
  expect(first).toBe('Monstera');

  // Le nom suit encore l'espèce.
  await pickSpecies('Monstera acuminata');
  expect(nameField().props.value).toBe('Monstera acuminata');

  await fireEvent.changeText(nameField(), 'Kiki');
  await pickSpecies('Monstera deliciosa');
  expect(nameField().props.value).toBe('Kiki');
});

it('garde le nom quand on retire l’espèce', async () => {
  await renderForm();
  await pickSpecies('Monstera deliciosa');
  await fireEvent.press(screen.getByLabelText(/^Espèce/));
  await fireEvent.press(screen.getByText('Aucune espèce'));
  expect(screen.getByLabelText('Nom').props.value).toBe('Monstera');
});
