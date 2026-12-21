import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/Button';
import { colors } from '@/ui/theme';

interface Props {
  /** Dernière pièce de la tournée : le bouton dit « Terminer » au lieu de « Pièce suivante ». */
  isLast: boolean;
  /** Toutes les plantes de la pièce ont une action : sans cela, le bouton reste désactivé. */
  canContinue: boolean;
  onNext: () => void;
  /** Quitte la tournée ; les plantes déjà notées le restent, les autres restent à voir. */
  onQuit: () => void;
}

/** Barre de la tournée : valider la pièce, ou quitter. */
export function RoundBar({ isLast, canContinue, onNext, onQuit }: Props) {
  return (
    <View style={styles.bar}>
      {!canContinue && (
        <Text style={styles.hint}>
          Notez chaque plante pour {isLast ? 'terminer' : 'passer à la pièce suivante'}.
        </Text>
      )}
      <View style={styles.actions}>
        <Button label="Quitter" size="small" variant="secondary" onPress={onQuit} />
        <Button
          label={isLast ? 'Terminer' : 'Pièce suivante'}
          disabled={!canContinue}
          onPress={onNext}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    gap: 10,
    padding: 12,
    borderTopWidth: 2,
    borderTopColor: colors.soft,
    backgroundColor: colors.background,
  },
  hint: { fontSize: 15, color: colors.muted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
});
