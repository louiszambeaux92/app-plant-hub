import { deleteAllPhotoFiles, deletePhotoFile } from './photo-storage';

const mockDelete = jest.fn();
const mockDeleteFolder = jest.fn();
let mockExists = true;
let mockFolderExists = true;
jest.mock('expo-file-system', () => ({
  Paths: { document: 'file:///document' },
  Directory: jest.fn(() => ({
    get exists() {
      return mockFolderExists;
    },
    delete: mockDeleteFolder,
  })),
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
  mockFolderExists = true;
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

describe('deleteAllPhotoFiles', () => {
  it('supprime le dossier des photos, orphelines comprises', () => {
    deleteAllPhotoFiles();
    expect(mockDeleteFolder).toHaveBeenCalled();
  });

  it('ne fait rien sans dossier, et ignore une erreur de suppression', () => {
    mockFolderExists = false;
    deleteAllPhotoFiles();
    expect(mockDeleteFolder).not.toHaveBeenCalled();
    mockFolderExists = true;
    mockDeleteFolder.mockImplementationOnce(() => {
      throw new Error('verrouillé');
    });
    expect(() => deleteAllPhotoFiles()).not.toThrow();
  });
});
