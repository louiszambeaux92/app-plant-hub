import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { colors } from './theme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  size?: 'large' | 'small';
  /** primary : pastille pleine ; secondary : bordée ; danger : texte rouge, pour supprimer. */
  variant?: 'primary' | 'secondary' | 'danger';
};

export function Button({ label, size = 'large', variant = 'primary', ...props }: Props) {
  return (
    // Les props passent avant le style : Link (asChild) transmet un style vide qui l'écraserait.
    <Pressable
      accessibilityRole="button"
      {...props}
      style={[
        styles.button,
        styles[variant],
        size === 'small' && styles.small,
        props.disabled && styles.disabled,
      ]}
    >
      <Text
        style={[styles.label, styles[`${variant}Label`], size === 'small' && styles.smallLabel]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    // 44 px au moins, même en petite taille : taille minimale conseillée pour une cible tactile.
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 2,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  primary: { backgroundColor: colors.primary, borderColor: colors.primary },
  secondary: { borderColor: colors.border },
  danger: { borderColor: 'transparent' },
  small: { paddingHorizontal: 16, paddingVertical: 6 },
  disabled: { opacity: 0.4 },
  label: { fontSize: 17, fontWeight: '800' },
  primaryLabel: { color: colors.onPrimary },
  secondaryLabel: { color: colors.primary },
  dangerLabel: { color: colors.error },
  smallLabel: { fontSize: 15 },
});
