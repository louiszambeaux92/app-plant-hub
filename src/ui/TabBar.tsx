import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from './Icon';
import { colors, fonts, radius, spacing } from './theme';

const BAR_HEIGHT = 64;
const icons: Record<string, IconName> = { index: 'home', plants: 'leaf', settings: 'sliders' };

/** Hauteur que la barre flottante recouvre en bas d'un onglet : à réserver dans le contenu. */
export function useTabBarSpace() {
  return useSafeAreaInsets().bottom + spacing.s + BAR_HEIGHT;
}

/** Barre d'onglets flottante, à icônes et libellés. */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View role="tablist" style={[styles.bar, { bottom: insets.bottom + spacing.s }]}>
      {state.routes.map((route, index) => {
        const focused = index === state.index;
        const label = descriptors[route.key].options.title ?? route.name;
        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            role="tab"
            accessibilityState={{ selected: focused }}
            onPress={onPress}
            style={[styles.tab, focused && styles.focused]}
          >
            <Icon
              name={icons[route.name] ?? 'leaf'}
              size={22}
              color={focused ? colors.onPrimary : colors.muted}
            />
            <Text
              numberOfLines={1}
              // La barre a une hauteur fixe.
              maxFontSizeMultiplier={1.3}
              adjustsFontSizeToFit
              style={[styles.label, focused && styles.focusedLabel]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: spacing.l,
    right: spacing.l,
    height: BAR_HEIGHT,
    flexDirection: 'row',
    gap: spacing.xs,
    padding: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    // Seule ombre de l'application : elle détache la barre du contenu qui passe dessous.
    elevation: 8,
    shadowColor: colors.text,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  // L'onglet actif est une capsule pleine, concentrique à la barre.
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  focused: { backgroundColor: colors.header },
  label: { fontFamily: fonts.semibold, fontSize: 12, color: colors.muted },
  focusedLabel: { color: colors.onPrimary },
});
