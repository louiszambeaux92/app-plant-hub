import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { colors } from './theme';

type Props = Omit<TextInputProps, 'style'> & { invalid?: boolean };

/** Champ de saisie bordé, aux couleurs de l'application. */
export function TextField({ invalid, ...props }: Props) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      style={[styles.input, invalid && styles.invalid]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 17,
    color: colors.text,
  },
  invalid: { borderColor: colors.error },
});
