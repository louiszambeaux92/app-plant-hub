import { saveWithPhoto } from './photo-choice';
import { deletePhotoFile, storePhoto } from './photo-storage';

jest.mock('./photo-storage', () => ({
  storePhoto: jest.fn(async (_uri: string, id: string) => `photos/${id}.jpg`),
  deletePhotoFile: jest.fn(),
}));

const newId = () => 'new';

beforeEach(() => jest.clearAllMocks());

describe('saveWithPhoto', () => {
  it('ne touche à aucun fichier quand la photo ne change pas', async () => {
    const save = jest.fn(() => 'ok');
    await saveWithPhoto({ kind: 'unchanged' }, newId, 'photos/old.jpg', save);
    expect(save).toHaveBeenCalledWith(undefined);
    expect(storePhoto).not.toHaveBeenCalled();
    expect(deletePhotoFile).not.toHaveBeenCalled();
  });

  it('range la nouvelle photo puis supprime l’ancienne', async () => {
    const save = jest.fn();
    await saveWithPhoto(
      { kind: 'picked', uri: 'file:///cache/a.jpg' },
      newId,
      'photos/old.jpg',
      save,
    );
    expect(storePhoto).toHaveBeenCalledWith('file:///cache/a.jpg', 'new');
    expect(save).toHaveBeenCalledWith('photos/new.jpg');
    expect(deletePhotoFile).toHaveBeenCalledWith('photos/old.jpg');
  });

  it('retire la photo : null en base, ancien fichier supprimé', async () => {
    const save = jest.fn();
    await saveWithPhoto({ kind: 'removed' }, newId, 'photos/old.jpg', save);
    expect(save).toHaveBeenCalledWith(null);
    expect(deletePhotoFile).toHaveBeenCalledWith('photos/old.jpg');
  });

  it('supprime la nouvelle photo et garde l’ancienne si l’enregistrement échoue', async () => {
    const save = jest.fn(() => {
      throw new Error('disque plein');
    });
    await expect(
      saveWithPhoto({ kind: 'picked', uri: 'file:///cache/a.jpg' }, newId, 'photos/old.jpg', save),
    ).rejects.toThrow('disque plein');
    expect(deletePhotoFile).toHaveBeenCalledTimes(1);
    expect(deletePhotoFile).toHaveBeenCalledWith('photos/new.jpg');
  });
});
