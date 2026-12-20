import { Directory, File, Paths } from 'expo-file-system';

const folder = 'photos';

/** Fichier d'une photo, d'après son chemin relatif enregistré en base (ADR5). */
function photoFile(path: string): File {
  return new File(Paths.document, ...path.split('/'));
}

function ensureFolder(): void {
  const directory = new Directory(Paths.document, folder);
  if (!directory.exists) directory.create();
}

/** Chemin relatif de la photo d'identifiant donné. */
export function photoPathFor(id: string): string {
  return `${folder}/${id}.jpg`;
}

/** Adresse à afficher pour un chemin relatif. */
export function photoUri(path: string): string {
  return photoFile(path).uri;
}

/** Déplace une photo temporaire dans le dossier de l'application et renvoie son chemin relatif. */
export async function storePhoto(temporaryUri: string, id: string): Promise<string> {
  ensureFolder();
  const path = photoPathFor(id);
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

/** Contenu d'une photo, ou null si son fichier n'existe plus. */
export async function readPhoto(path: string): Promise<Uint8Array | null> {
  const file = photoFile(path);
  return file.exists ? file.bytes() : null;
}

/** Écrit une photo à partir de son contenu et renvoie son chemin relatif. */
export function writePhoto(bytes: Uint8Array, id: string): string {
  ensureFolder();
  const path = photoPathFor(id);
  photoFile(path).write(bytes);
  return path;
}

/** Supprime toutes les photos, y compris celles qu'aucune plante ne référence plus. */
export function deleteAllPhotoFiles(): void {
  try {
    const directory = new Directory(Paths.document, folder);
    if (directory.exists) directory.delete();
  } catch {
    // Les fichiers restants sont des orphelins sans conséquence.
  }
}
