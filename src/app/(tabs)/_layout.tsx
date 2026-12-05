import { Tabs } from 'expo-router/js-tabs';

import { colors } from '@/ui/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Onglets en texte seul, en pastille, comme sur la maquette « Liste ».
        tabBarIconStyle: { display: 'none' },
        tabBarLabelPosition: 'beside-icon',
        tabBarActiveTintColor: colors.onPrimary,
        tabBarInactiveTintColor: colors.primary,
        tabBarActiveBackgroundColor: colors.primary,
        tabBarItemStyle: { margin: 6, borderRadius: 999 },
        tabBarLabelStyle: { fontSize: 14, fontWeight: '700' },
        tabBarStyle: { borderTopColor: colors.soft, borderTopWidth: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Aujourd’hui' }} />
      <Tabs.Screen name="plants" options={{ title: 'Mes plantes' }} />
      <Tabs.Screen name="add" options={{ title: 'Ajouter' }} />
      <Tabs.Screen name="settings" options={{ title: 'Réglages' }} />
    </Tabs>
  );
}
