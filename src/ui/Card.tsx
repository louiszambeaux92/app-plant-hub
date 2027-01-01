import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CareBadge, type CareKind } from './CareBadge';
import { colors, fonts, radius, spacing } from './theme';

interface Props {
  title: string;
  /** Pastille du soin, devant le titre. */
  kind?: CareKind;
  /** Carte de formulaire : ses champs sont plus espacés. */
  spaced?: boolean;
  children: ReactNode;
}

/** Bloc délimité, avec son titre. */
export function Card({ title, kind, spaced, children }: Props) {
  return (
    <View style={[styles.card, spaced && styles.spaced]}>
      <View style={styles.header}>
        {kind && <CareBadge kind={kind} size={36} />}
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

/** Lignes d'information d'une carte. */
export const cardText = StyleSheet.create({
  strong: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  detail: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
});

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    padding: spacing.l,
    borderRadius: radius.m,
    backgroundColor: colors.surface,
  },
  spaced: { gap: spacing.l },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  title: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
});
