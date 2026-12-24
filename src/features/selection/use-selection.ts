import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler } from 'react-native';

const none: ReadonlySet<string> = new Set();

/** Plantes choisies sur un écran. La sélection est en cours dès qu'une plante l'est. */
export function useSelection(plants: readonly { id: string }[]) {
  const [ids, setIds] = useState(none);
  // Une plante supprimée entre-temps ne compte plus, pour le bouton retour non plus.
  const selectedIds = plants.flatMap((plant) => (ids.has(plant.id) ? [plant.id] : []));
  const active = selectedIds.length > 0;

  const toggle = useCallback((id: string) => {
    setIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  // Ajoute sans retirer : une plante cochée puis masquée par un filtre reste choisie.
  const addAll = useCallback((added: string[]) => {
    setIds((current) => new Set([...current, ...added]));
  }, []);
  const clear = useCallback(() => setIds(none), []);

  // Le bouton retour d'Android quitte la sélection, seulement quand l'écran est affiché.
  useFocusEffect(
    useCallback(() => {
      if (!active) return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        clear();
        return true;
      });
      return () => subscription.remove();
    }, [active, clear]),
  );

  return { ids, selectedIds, active, toggle, addAll, clear };
}
