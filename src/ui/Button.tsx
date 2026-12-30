import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { Icon, type IconName } from './Icon';
import { colors, fonts, radius, spacing } from './theme';

/** Fond et texte de chaque variante. */
const variants = {
  /** L'action principale de l'écran : une seule. */
  primary: { background: colors.primary, color: colors.onPrimary },
  secondary: { background: colors.surface, color: colors.primary },
  soft: { background: colors.soft, color: colors.primary },
  danger: { background: 'transparent', color: colors.error },
  accent: { background: colors.accent, color: colors.onPrimary },
  water: { background: colors.water, color: colors.onPrimary },
  feed: { background: colors.feedSoft, color: colors.feed },
  pest: { background: colors.pestSoft, color: colors.pest },
  /** Sur l'en-tête vert. */
  onHeader: { background: colors.background, color: colors.header },
} as const;

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  size?: 'large' | 'small';
  variant?: keyof typeof variants;
  /** Icône devant le libellé. */
  icon?: IconName;
  /** Action secondaire, côte à côte avec une autre : petite, et de la hauteur de la rangée. */
  paired?: boolean;
  /** L'action principale d'un écran qui en propose plusieurs. */
  prominent?: boolean;
};

export function Button(allProps: Props) {
  const {
    label,
    icon,
    size = 'large',
    variant = 'primary',
    paired,
    prominent,
    ...props
  } = allProps;
  const { background, color } = variants[variant];
  return (
    // Les props passent avant le style : Link (asChild) transmet un style vide qui l'écraserait.
    <Pressable
      accessibilityRole="button"
      {...props}
      style={[
        styles.button,
        { backgroundColor: background },
        size === 'small' && styles.small,
        paired && styles.paired,
        prominent && styles.prominent,
        props.disabled && styles.disabled,
      ]}
    >
      <View style={styles.content}>
        {icon && <Icon name={icon} size={size === 'small' ? 18 : 20} color={color} />}
        <Text
          style={[
            styles.label,
            { color },
            size === 'small' && styles.smallLabel,
            prominent && styles.prominentLabel,
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.m,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.m,
  },
  // 44 px au moins : taille minimale conseillée pour une cible tactile.
  small: { minHeight: 44, paddingHorizontal: spacing.l, paddingVertical: spacing.s },
  paired: { flexGrow: 1, paddingHorizontal: spacing.s },
  prominent: { minHeight: 64 },
  disabled: { opacity: 0.4 },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.s },
  label: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 16, textAlign: 'center' },
  smallLabel: { fontSize: 14 },
  prominentLabel: { fontSize: 18 },
});
