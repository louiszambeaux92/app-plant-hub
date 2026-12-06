import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { colors } from './theme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  size?: 'large' | 'small';
};

/** Bouton principal, en pastille pleine. */
export function Button({ label, size = 'large', ...props }: Props) {
  const small = size === 'small';
  return (
    // Les props passent avant le style : Link (asChild) transmet un style vide qui l'écraserait.
    <Pressable accessibilityRole="button" {...props} style={[styles.button, small && styles.small]}>
      <Text style={[styles.label, small && styles.smallLabel]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 14,
    backgroundColor: colors.primary,
  },
  small: { paddingHorizontal: 16, paddingVertical: 8 },
  label: { fontSize: 17, fontWeight: '800', color: colors.onPrimary },
  smallLabel: { fontSize: 15 },
});
