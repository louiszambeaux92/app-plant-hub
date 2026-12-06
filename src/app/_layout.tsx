import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack } from 'expo-router';
import { Text, View } from 'react-native';

import { db } from '@/db/client';
import migrations from '@/db/migrations/migrations';

export default function RootLayout() {
  const { success, error } = useMigrations(db, migrations);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text>La base de données n’a pas pu être préparée : {error.message}</Text>
      </View>
    );
  }
  if (!success) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="plants/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="plants/[id]/edit" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
