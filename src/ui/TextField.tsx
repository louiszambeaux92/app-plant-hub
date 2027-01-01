import { useRef, type ComponentRef } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { colors, fonts, radius } from './theme';

type Props = Omit<TextInputProps, 'style' | 'autoFocus' | 'onLayout' | 'ref'> & {
  invalid?: boolean;
  /** Champ apparu après un choix : le cibler et ouvrir le clavier. */
  focusOnShow?: boolean;
};

/** Champ de saisie bordé, aux couleurs de l'application. */
export function TextField({ invalid, focusOnShow, ...props }: Props) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const focused = useRef(false);
  // Pas `autoFocus` : sur Android, le champ est ciblé avant d'être placé et le formulaire
  // remonte tout en haut.
  const focusOnce = () => {
    if (!focusOnShow || focused.current) return;
    focused.current = true;
    requestAnimationFrame(() => input.current?.focus());
  };
  return (
    <TextInput
      ref={input}
      onLayout={focusOnce}
      placeholderTextColor={colors.muted}
      style={[styles.input, invalid && styles.invalid]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.text,
  },
  invalid: { borderColor: colors.error },
});
