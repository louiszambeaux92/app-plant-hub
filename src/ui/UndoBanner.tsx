import { StyleSheet, Text, View } from 'react-native';

import { Button } from './Button';
import { colors } from './theme';

/** Bandeau « 3 plantes arrosées · Annuler », affiché quelques secondes après une action. */
export function UndoBanner({ message, onUndo }: { message: string; onUndo: () => void }) {
  return (
    // Lu par le lecteur d'écran dès son apparition.
    <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Text style={styles.message} numberOfLines={2}>
        {message}
      </Text>
      <Button label="Annuler" size="small" variant="secondary" onPress={onUndo} />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingLeft: 20,
    paddingRight: 8,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 999,
    backgroundColor: colors.soft,
  },
  message: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
});
