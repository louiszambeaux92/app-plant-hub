import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts } from './theme';

interface Props {
  title: string;
  /** Bouton affiché à droite du titre. */
  action?: ReactNode;
  /** Lien de retour au-dessus du titre, pour les écrans hors des onglets. */
  back?: { label: string; onPress: () => void };
  children?: ReactNode;
}

export function Screen({ title, action, back, children }: Props) {
  return (
    // Sans barre d'onglets, l'écran gère lui-même la marge du bas.
    <SafeAreaView edges={back ? ['top', 'bottom'] : ['top']} style={styles.container}>
      {back && (
        <Pressable accessibilityRole="link" onPress={back.onPress} hitSlop={12}>
          <Text style={styles.back}>← {back.label}</Text>
        </Pressable>
      )}
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {action}
      </View>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 12, paddingHorizontal: 16, backgroundColor: colors.background },
  back: { marginTop: 16, fontFamily: fonts.semibold, fontSize: 16, color: colors.primary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
  },
  title: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 26, color: colors.text },
});
