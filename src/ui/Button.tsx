import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { colors } from './theme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  size?: 'large' | 'small';
  /** primary : pastille pleine ; secondary : bordée ; soft : fond vert pâle ; danger : texte rouge. */
  variant?: 'primary' | 'secondary' | 'soft' | 'danger';
  /** Emoji devant le libellé. Décoratif : le lecteur d'écran ne lit que le libellé. */
  icon?: string;
};

export function Button({ label, icon, size = 'large', variant = 'primary', ...props }: Props) {
  return (
    // Les props passent avant le style : Link (asChild) transmet un style vide qui l'écraserait.
    <Pressable
      accessibilityRole="button"
      // Sans cela, l'emoji entrerait dans le nom du bouton.
      accessibilityLabel={icon ? label : undefined}
      {...props}
      style={[
        styles.button,
        styles[variant],
        size === 'small' && styles.small,
        props.disabled && styles.disabled,
      ]}
    >
      <View style={styles.content}>
        {icon && (
          <Text
            accessible={false}
            importantForAccessibility="no"
            style={[styles.icon, size === 'small' && styles.smallLabel]}
          >
            {icon}
          </Text>
        )}
        <Text
          style={[styles.label, styles[`${variant}Label`], size === 'small' && styles.smallLabel]}
        >
          {label}
        </Text>
      </View>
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
  soft: { backgroundColor: colors.soft, borderColor: colors.soft },
  danger: { borderColor: 'transparent' },
  small: { paddingHorizontal: 16, paddingVertical: 6 },
  disabled: { opacity: 0.4 },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  icon: { fontSize: 17 },
  label: { fontSize: 17, fontWeight: '800' },
  primaryLabel: { color: colors.onPrimary },
  secondaryLabel: { color: colors.primary },
  softLabel: { color: colors.primary },
  dangerLabel: { color: colors.error },
  smallLabel: { fontSize: 15 },
});
