import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Screen } from './Screen';

interface Props {
  title: string;
  /** Fermeture par « Retour » ou par le bouton retour d'Android. */
  onClose: () => void;
  children: ReactNode;
}

/** Saisie en plein écran, par-dessus l'écran en cours. */
export function Sheet({ title, onClose, children }: Props) {
  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      {/* Un Modal est hors de l'arbre de l'application : il lui faut ses propres zones sûres. */}
      <SafeAreaProvider>
        {/* Fond blanc, même ouverte depuis un écran à icônes claires (« Aujourd'hui »). */}
        <StatusBar style="dark" />
        <Screen title={title} back={{ label: 'Retour', onPress: onClose }}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </Screen>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingBottom: 24 },
});
