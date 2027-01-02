import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/Button';
import { colors, fonts, spacing } from '@/ui/theme';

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
        <Button label="Quitter" size="small" variant="soft" onPress={onQuit} />
        <Button
          label={isLast ? 'Terminer' : 'Pièce suivante'}
          icon={isLast ? 'flag' : 'arrowRight'}
          disabled={!canContinue}
          onPress={onNext}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    gap: spacing.s,
    padding: spacing.m,
    borderTopWidth: 2,
    borderTopColor: colors.soft,
    backgroundColor: colors.background,
  },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.s,
  },
});
