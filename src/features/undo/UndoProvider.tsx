import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { undoEvents } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { UndoBanner } from '@/ui/UndoBanner';

/** Durée d'affichage du bandeau d'annulation. */
export const UNDO_DELAY_MS = 6000;

/** Hauteur de la barre d'onglets, que le bandeau ne doit pas recouvrir. */
const TAB_BAR_HEIGHT = 70;

type Announce = (message: string, eventIds: string[]) => void;

const UndoContext = createContext<Announce>(() => undefined);

/** Annonce une action qui vient d'être enregistrée, avec la possibilité de l'annuler. */
export function useAnnounceUndo(): Announce {
  return useContext(UndoContext);
}

interface Pending {
  message: string;
  eventIds: string[];
}

/**
 * Affiche le bandeau d'annulation par-dessus tous les écrans : l'action est souvent faite sur
 * l'écran de vérification, qui se ferme aussitôt. Une nouvelle annonce remplace la précédente.
 */
export function UndoProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setPending(null), UNDO_DELAY_MS);
    return () => clearTimeout(timer);
  }, [pending]);

  const announce = useCallback<Announce>(
    (message, eventIds) => setPending({ message, eventIds }),
    [],
  );

  const undo = () => {
    if (!pending) return;
    // Sans effet sur une action déjà annulée : un double appui ne fait rien de plus.
    undoEvents(db, context, pending.eventIds);
    setPending(null);
  };

  return (
    <UndoContext.Provider value={announce}>
      {children}
      {pending && (
        <View
          pointerEvents="box-none"
          style={[styles.overlay, { bottom: insets.bottom + TAB_BAR_HEIGHT + 8 }]}
        >
          <UndoBanner message={pending.message} onUndo={undo} />
        </View>
      )}
    </UndoContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 16, right: 16 },
});
