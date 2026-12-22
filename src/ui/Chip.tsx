import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from './theme';

interface Props {
  label: string;
  /** Libellé lu par le lecteur d'écran, quand « Arrosée » ne dit pas de quelle plante il s'agit. */
  accessibilityLabel?: string;
  selected: boolean;
  onPress: () => void;
}

/** Pastille de filtre. */
export function Chip({ label, accessibilityLabel, selected, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    // 44 px au moins : taille minimale conseillée pour une cible tactile.
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  label: { fontSize: 15, fontWeight: '700', color: colors.primary },
  selectedLabel: { color: colors.onPrimary },
});
