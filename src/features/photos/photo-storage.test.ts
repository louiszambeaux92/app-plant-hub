import { deletePhotoFile } from './photo-storage';

const mockDelete = jest.fn();
let mockExists = true;
jest.mock('expo-file-system', () => ({
  Paths: { document: 'file:///document' },
  Directory: jest.fn(),
  File: jest.fn(() => ({
    get exists() {
      return mockExists;
    },
    delete: mockDelete,
  })),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockExists = true;
});

describe('deletePhotoFile', () => {
  it('supprime le fichier', () => {
    deletePhotoFile('photos/a.jpg');
    expect(mockDelete).toHaveBeenCalled();
  });

  it('ne fait rien sans chemin ou sans fichier', () => {
    deletePhotoFile(null);
    mockExists = false;
    deletePhotoFile('photos/a.jpg');
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('ignore une erreur de suppression : ce n’est qu’un nettoyage', () => {
    mockDelete.mockImplementationOnce(() => {
      throw new Error('verrouillé');
    });
    expect(() => deletePhotoFile('photos/a.jpg')).not.toThrow();
  });
});
