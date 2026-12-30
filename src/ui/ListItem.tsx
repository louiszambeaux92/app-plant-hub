import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { colors, fonts, radius } from './theme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  subtitle?: string;
  /** danger : titre rouge, pour une action qui supprime. */
  tone?: 'default' | 'danger';
};

/** Entrée de liste encadrée, comme sur la maquette « Réglages ». */
export function ListItem({ title, subtitle, tone = 'default', ...props }: Props) {
  return (
    // Les props passent avant le style : Link (asChild) transmet un style vide qui l'écraserait.
    <Pressable accessibilityRole="button" {...props} style={styles.item}>
      <Text style={[styles.title, tone === 'danger' && styles.danger]}>{title}</Text>
      {subtitle !== undefined && (
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: { gap: 2, padding: 16, borderRadius: radius.m, backgroundColor: colors.surface },
  title: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  danger: { color: colors.error },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
});
