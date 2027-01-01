import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from './Icon';
import { LightStatusBar } from './LightStatusBar';
import { Monty } from './Monty';
import { colors, fonts, radius, spacing } from './theme';

interface Props {
  title: string;
  /** Lien de retour au-dessus du titre, pour les écrans hors des onglets. */
  back?: { label: string; onPress: () => void };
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

/** En-tête vert fixe, et une feuille blanche arrondie pour le contenu. */
export function HeaderLayout(props: Props) {
  const { title, back, subtitle, subtitleIsHeading, action, mainAction, perched, children } = props;
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.container}>
      <LightStatusBar />
      <View style={[styles.header, { paddingTop: insets.top + spacing.l }]}>
        {back && (
          <Pressable accessibilityRole="link" onPress={back.onPress} style={styles.back}>
            <Icon name="back" size={20} color={colors.onPrimary} />
            <Text style={styles.backLabel}>{back.label}</Text>
          </Pressable>
        )}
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
  back: {
    // Pas toute la largeur : un appui à côté fermerait l'écran et perdrait la saisie.
    alignSelf: 'flex-start',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  backLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onPrimary },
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
