import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { colors } from './theme';

type Props = Omit<PressableProps, 'children' | 'style'> & { label: string };

/** Bouton principal, en pastille pleine. */
export function Button({ label, ...props }: Props) {
  return (
    <Pressable accessibilityRole="button" style={styles.button} {...props}>
      <Text style={styles.label}>{label}</Text>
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
  label: { fontSize: 17, fontWeight: '800', color: colors.onPrimary },
});
