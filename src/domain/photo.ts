/** Taille maximale du grand côté d'une photo enregistrée, en pixels (ADR5). */
export const maxPhotoSize = 1600;
/** Qualité JPEG des photos enregistrées. */
export const photoQuality = 0.8;

/**
 * Redimensionnement à demander pour que le grand côté ne dépasse pas `max`.
 * Renvoie null si l'image tient déjà : on ne l'agrandit jamais.
 * Une seule dimension est donnée, l'autre suit le rapport de l'image.
 */
export function photoResize(
  width: number,
  height: number,
  max: number = maxPhotoSize,
): { width: number | null; height: number | null } | null {
  if (width >= height) return width > max ? { width: max, height: null } : null;
  return height > max ? { width: null, height: max } : null;
}
