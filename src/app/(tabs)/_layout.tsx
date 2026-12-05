import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/ui/TabBar';

export default function TabLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Aujourd’hui' }} />
      <Tabs.Screen name="plants" options={{ title: 'Mes plantes' }} />
      <Tabs.Screen name="add" options={{ title: 'Ajouter' }} />
      <Tabs.Screen name="settings" options={{ title: 'Réglages' }} />
    </Tabs>
  );
}
