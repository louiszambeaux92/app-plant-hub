import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from './Icon';
import { colors, radius } from './theme';

const kinds = {
  due: { icon: 'search', color: colors.due, soft: colors.dueSoft },
  water: { icon: 'drop', color: colors.water, soft: colors.waterSoft },
  feed: { icon: 'flask', color: colors.feed, soft: colors.feedSoft },
  pest: { icon: 'bug', color: colors.pest, soft: colors.pestSoft },
  done: { icon: 'check', color: colors.onPrimary, soft: colors.primary },
} as const;

export type CareKind = keyof typeof kinds;

interface Props {
  kind: CareKind;
  size?: number;
  /** Autre icône dans les mêmes couleurs que « fait » : ce qui vient d'être noté. */
  icon?: IconName;
}

/** Pastille ronde d'un soin, posée sur une photo. */
export function CareBadge({ kind, size = 40, icon }: Props) {
  const { color, soft, icon: defaultIcon } = kinds[kind];
  return (
    <View style={[styles.badge, { width: size, height: size, backgroundColor: soft }]}>
      <Icon name={icon ?? defaultIcon} size={size / 2} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.background,
    borderRadius: radius.pill,
  },
});
