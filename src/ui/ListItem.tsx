import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { Icon, type IconName } from './Icon';
import { colors, fonts, radius, spacing } from './theme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  subtitle?: string;
  icon: IconName;
  /** L'entrée ouvre un autre écran : un chevron le montre. */
  opensScreen?: boolean;
  /** danger : en rouge, pour une action qui supprime. */
  tone?: 'default' | 'danger';
};

/** Entrée d'une liste de réglages : icône, titre et explication. */
export function ListItem({
  title,
  subtitle,
  icon,
  opensScreen,
  tone = 'default',
  ...props
}: Props) {
  const color = tone === 'danger' ? colors.error : colors.primary;
  return (
    // Les props passent avant le style : Link (asChild) transmet un style vide qui l'écraserait.
    <Pressable accessibilityRole="button" {...props} style={styles.item}>
      <View style={[styles.icon, tone === 'danger' && styles.dangerIcon]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, tone === 'danger' && { color }]}>{title}</Text>
        {subtitle !== undefined && (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        )}
      </View>
      {opensScreen && <Icon name="arrowRight" size={20} color={colors.muted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    padding: spacing.l,
    borderRadius: radius.m,
    backgroundColor: colors.surface,
  },
  icon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
  },
  dangerIcon: { backgroundColor: colors.pestSoft },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
});
