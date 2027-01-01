import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/Button';
import { colors, fonts, spacing } from '@/ui/theme';

interface Props {
  /** Absent : seule la sortie de la série est proposée (avant toute pièce). */
  onNextRoom?: () => void;
  onStop: () => void;
}

/**
 * Actions sur la pièce, à part des actions sur la plante : un trait, un titre, des boutons pâles
 * et d'autres icônes que ceux qui ajoutent une plante.
 */
export function SeriesExits({ onNextRoom, onStop }: Props) {
  return (
    <View style={styles.group}>
      {onNextRoom && <Text style={styles.title}>Cette pièce est terminée ?</Text>}
      {onNextRoom && (
        <Button label="Pièce suivante" icon="arrowRight" variant="soft" onPress={onNextRoom} />
      )}
      <Button label="Terminer les ajouts" icon="flag" variant="soft" onPress={onStop} />
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: spacing.m,
    marginTop: spacing.s,
    paddingTop: spacing.l,
    borderTopWidth: 2,
    borderTopColor: colors.soft,
  },
  title: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
});
