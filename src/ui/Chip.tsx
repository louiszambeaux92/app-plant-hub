import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { colors, fonts, radius, spacing } from './theme';

/** Couleur forte (texte, ou fond quand la pastille est choisie) et fond doux de chaque teinte. */
const tones = {
  // Vert doux : visible sur le blanc comme sur le fond gris des cartes.
  default: { strong: colors.primary, soft: colors.soft },
  water: { strong: colors.water, soft: colors.waterSoft },
  due: { strong: colors.due, soft: colors.dueSoft },
  feed: { strong: colors.feed, soft: colors.feedSoft },
  pest: { strong: colors.pest, soft: colors.pestSoft },
} as const;

interface Props {
  label: string;
  /** Libellé lu par le lecteur d'écran, quand « Arrosée » ne dit pas de quelle plante il s'agit. */
  accessibilityLabel?: string;
  selected: boolean;
  /** Icône devant le libellé. */
  icon?: IconName;
  /** Nombre affiché dans sa propre pastille, après le libellé. */
  count?: number;
  /** Couleur d'un soin, pour distinguer les filtres. */
  tone?: keyof typeof tones;
  onPress: () => void;
}

/** Pastille de filtre ou de choix : fond doux, et fond plein quand elle est choisie. */
export function Chip({
  label,
  accessibilityLabel,
  selected,
  icon,
  count,
  tone = 'default',
  onPress,
}: Props) {
  const { strong, soft } = tones[tone];
  const color = selected ? colors.onPrimary : strong;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ?? (count === undefined ? undefined : `${label} ${count}`)
      }
      accessibilityState={{ selected }}
      style={[styles.chip, { backgroundColor: selected ? strong : soft }]}
    >
      {icon && <Icon name={icon} size={16} color={color} />}
      <Text style={[styles.label, { color }]}>{label}</Text>
      {count !== undefined && (
        // Couleurs inversées : le nombre se détache du libellé.
        <View style={[styles.count, { backgroundColor: color }]}>
          <Text style={[styles.countLabel, { color: selected ? strong : colors.onPrimary }]}>
            {count}
          </Text>
        </View>
      )}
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
    paddingHorizontal: spacing.m,
    paddingVertical: 6,
  },
  // Passe à la ligne plutôt que de déborder, avec une grande police.
  label: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 13, textAlign: 'center' },
  count: {
    minWidth: 22,
    // Hauteur minimale : le chiffre grandit avec la taille de texte du téléphone.
    minHeight: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: radius.pill,
  },
  // Sans ces réglages, Android ajoute à Poppins une marge inégale qui décentre le chiffre.
  countLabel: {
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
});
