import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlantPhoto } from '@/features/photos/PlantPhoto';
import { Icon, type IconName } from '@/ui/Icon';
import { LightStatusBar } from '@/ui/LightStatusBar';
import { colors, fonts, radius, spacing } from '@/ui/theme';

interface Props {
  name: string;
  photoPath: string | null;
  back: { label: string; onPress: () => void };
  onEdit: () => void;
  /** Photo basse, quand les actions doivent rester visibles sans défiler. */
  compact?: boolean;
  /** Sous le nom : espèce, pièce, rythme. */
  details: ReactNode;
  children: ReactNode;
}

function RoundButton({
  icon,
  label,
  role,
  onPress,
}: {
  icon: IconName;
  label: string;
  role: 'link' | 'button';
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.round}
    >
      <Icon name={icon} size={22} color={colors.header} />
    </Pressable>
  );
}

/** Page d'une plante : grande photo, puis une feuille blanche avec son nom et ses actions. */
export function PlantPage(props: Props) {
  const { name, photoPath, back, onEdit, compact, details, children } = props;
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.container}>
      <LightStatusBar />
      <View style={[styles.statusBar, { height: insets.top }]} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <PlantPhoto
            path={photoPath}
            style={photoPath && !compact ? styles.photo : styles.lowPhoto}
          />
          <View style={styles.overPhoto}>
            <RoundButton icon="back" label={back.label} role="link" onPress={back.onPress} />
            <RoundButton icon="pencil" label="Modifier" role="button" onPress={onEdit} />
          </View>
        </View>
        <View style={styles.sheet}>
          <View>
            <Text accessibilityRole="header" style={styles.name}>
              {name}
            </Text>
            {details}
          </View>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

/** Ligne de détail sous le nom. */
export const pageText = StyleSheet.create({
  detail: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  statusBar: { backgroundColor: colors.header },
  // Format vertical d'un téléphone : une photo horizontale est recadrée.
  photo: { aspectRatio: 3 / 4 },
  // Sans photo, le motif n'a pas besoin de toute cette hauteur.
  lowPhoto: { aspectRatio: 4 / 3 },
  overPhoto: {
    position: 'absolute',
    top: spacing.m,
    left: spacing.l,
    right: spacing.l,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  round: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.s,
    backgroundColor: colors.background,
  },
  sheet: {
    marginTop: -spacing.xl,
    padding: spacing.l,
    gap: spacing.m,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
  },
  name: { fontFamily: fonts.bold, fontSize: 24, color: colors.text },
});
