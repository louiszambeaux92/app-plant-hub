import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/ui/theme';

/** Coche posée en haut à gauche d'une photo pendant la sélection. */
export function SelectedMark({ selected }: { selected: boolean }) {
  return (
    <View style={[styles.mark, selected && styles.selected]}>
      <Text style={styles.text}>{selected ? '✓' : ''}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.primary,
    borderRadius: 999,
    backgroundColor: colors.background,
  },
  selected: { backgroundColor: colors.primary },
  text: { fontSize: 16, fontWeight: '800', color: colors.onPrimary },
});
