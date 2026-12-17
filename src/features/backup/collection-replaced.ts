// Après un import, ce qu'un écran garde en mémoire (une tournée en cours) ne correspond plus à la base.
const listeners = new Set<() => void>();

/** S'abonne au remplacement de la collection ; renvoie le désabonnement. */
export function onCollectionReplaced(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyCollectionReplaced(): void {
  listeners.forEach((listener) => listener());
}
