import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from './theme';

/** Barre d'onglets en texte, l'onglet actif dans une pastille (maquettes « Main » et « Liste »). */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View role="tablist" style={[styles.bar, { paddingBottom: insets.bottom + 8 }]}>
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
            <Text
              numberOfLines={1}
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
    flexDirection: 'row',
    gap: 4,
    paddingTop: 8,
    paddingHorizontal: 8,
    borderTopWidth: 2,
    borderTopColor: colors.soft,
    backgroundColor: colors.background,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 6,
    borderRadius: 999,
  },
  focused: { backgroundColor: colors.primary },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  focusedLabel: { color: colors.onPrimary },
});
