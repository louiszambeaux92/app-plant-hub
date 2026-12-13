import { Directory, File, Paths } from 'expo-file-system';

const folder = 'photos';

/** Fichier d'une photo, d'après son chemin relatif enregistré en base (ADR5). */
function photoFile(path: string): File {
  return new File(Paths.document, ...path.split('/'));
}

/** Adresse à afficher pour un chemin relatif. */
export function photoUri(path: string): string {
  return photoFile(path).uri;
}

/** Déplace une photo temporaire dans le dossier de l'application et renvoie son chemin relatif. */
export async function storePhoto(temporaryUri: string, id: string): Promise<string> {
  const directory = new Directory(Paths.document, folder);
  if (!directory.exists) directory.create();
  const path = `${folder}/${id}.jpg`;
  await new File(temporaryUri).move(photoFile(path));
  return path;
}

/**
 * Supprime le fichier d'une photo ; sans effet s'il n'existe plus.
 * C'est un nettoyage : une erreur est ignorée pour ne pas faire échouer l'opération qui l'appelle.
 */
export function deletePhotoFile(path: string | null | undefined): void {
  if (!path) return;
  try {
    const file = photoFile(path);
    if (file.exists) file.delete();
  } catch {
    // Fichier orphelin tolérable.
  }
}
