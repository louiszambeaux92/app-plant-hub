import { deletePhotoFile, storePhoto } from './photo-storage';

/**
 * Ce que l'utilisateur a décidé pour la photo dans un formulaire.
 * La photo choisie reste un fichier temporaire jusqu'à l'enregistrement : annuler ne laisse rien.
 */
export type PhotoChoice =
  { kind: 'unchanged' } | { kind: 'removed' } | { kind: 'picked'; uri: string };

export const unchangedPhoto: PhotoChoice = { kind: 'unchanged' };

/** Chemin à enregistrer en base : undefined si la photo ne change pas, null si on la retire. */
export async function commitPhotoChoice(
  choice: PhotoChoice,
  newId: () => string,
): Promise<string | null | undefined> {
  if (choice.kind === 'unchanged') return undefined;
  if (choice.kind === 'removed') return null;
  return storePhoto(choice.uri, newId());
}

/**
 * Enregistre la photo choisie puis appelle `save` avec son chemin.
 * Si `save` échoue, la nouvelle photo est supprimée ; sinon l'ancienne l'est.
 */
export async function saveWithPhoto<T>(
  choice: PhotoChoice,
  newId: () => string,
  previousPath: string | null,
  save: (photoPath: string | null | undefined) => T,
): Promise<T> {
  const photoPath = await commitPhotoChoice(choice, newId);
  let result: T;
  try {
    result = save(photoPath);
  } catch (error) {
    if (choice.kind === 'picked') deletePhotoFile(photoPath);
    throw error;
  }
  if (photoPath !== undefined && previousPath !== photoPath) deletePhotoFile(previousPath);
  return result;
}
