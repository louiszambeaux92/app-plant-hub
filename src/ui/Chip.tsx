import { Pressable, StyleSheet, Text } from 'react-native';

import { Icon, type IconName } from './Icon';

import { colors, fonts, radius } from './theme';

interface Props {
  label: string;
  /** Libellé lu par le lecteur d'écran, quand « Arrosée » ne dit pas de quelle plante il s'agit. */
  accessibilityLabel?: string;
  selected: boolean;
  /** Icône devant le libellé. */
  icon?: IconName;
  onPress: () => void;
}

/** Pastille de filtre. */
export function Chip({ label, accessibilityLabel, selected, icon, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.selected]}
    >
      {icon && <Icon name={icon} size={18} color={selected ? colors.onPrimary : colors.primary} />}
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    // 44 px au moins : taille minimale conseillée pour une cible tactile.
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  selected: { backgroundColor: colors.primary },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  selectedLabel: { color: colors.onPrimary },
});
