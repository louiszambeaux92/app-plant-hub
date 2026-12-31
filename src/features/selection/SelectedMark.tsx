import { StyleSheet, View } from 'react-native';

import { Icon } from '@/ui/Icon';
import { colors } from '@/ui/theme';

/** Coche posée en haut à gauche d'une photo pendant la sélection. */
export function SelectedMark({ selected }: { selected: boolean }) {
  return (
    <View style={[styles.mark, selected && styles.selected]}>
      {selected && <Icon name="check" size={18} color={colors.onPrimary} />}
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
});
