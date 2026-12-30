import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Monty } from '@/ui/Monty';
import { colors, fonts, radius, spacing } from '@/ui/theme';

interface Props {
  title: string;
  subtitle?: string;
  /** « Pièce 1 sur 2 » : le lecteur d'écran peut y sauter. */
  subtitleIsHeading?: boolean;
  /** Bouton à droite du titre. */
  action?: ReactNode;
  /** Sous le sous-titre : le départ de la tournée. */
  mainAction?: ReactNode;
  /** Monty posé sur le bord de l'en-tête. */
  perched?: boolean;
  children: ReactNode;
}

/** « Aujourd'hui » : en-tête vert fixe, et une feuille blanche arrondie pour le contenu. */
export function TodayLayout(props: Props) {
  const { title, subtitle, subtitleIsHeading, action, mainAction, perched, children } = props;
  const insets = useSafeAreaInsets();
  // Icônes claires sur le vert, seulement quand cet écran est devant : il reste monté derrière.
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  return (
    <View style={styles.container}>
      {focused && <StatusBar style="light" />}
      <View style={[styles.header, { paddingTop: insets.top + spacing.l }]}>
        <View style={styles.titleRow}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          {action}
        </View>
        {subtitle !== undefined && (
          <Text
            accessibilityRole={subtitleIsHeading ? 'header' : undefined}
            style={styles.subtitle}
          >
            {subtitle}
          </Text>
        )}
        {mainAction && (
          <View style={[styles.mainAction, perched && styles.besideMonty]}>{mainAction}</View>
        )}
      </View>
      {perched && (
        <View style={styles.edge} pointerEvents="none">
          <View style={styles.monty}>
            <Monty size={64} />
          </View>
        </View>
      )}
      <View style={styles.sheet}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.header },
  header: { paddingHorizontal: spacing.l, paddingBottom: spacing.l, gap: spacing.xs },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.m,
  },
  title: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 26, color: colors.onPrimary },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.soft },
  mainAction: { alignItems: 'flex-start', marginTop: spacing.s },
  besideMonty: { paddingRight: 72 },
  // Hauteur nulle entre l'en-tête et la feuille : Monty s'y pose sans déplacer le contenu.
  edge: { height: 0, zIndex: 1 },
  monty: { position: 'absolute', right: spacing.xl, bottom: -6 },
  sheet: {
    flex: 1,
    overflow: 'hidden',
    paddingHorizontal: spacing.l,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
  },
});
