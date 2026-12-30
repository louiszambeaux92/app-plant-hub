import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text } from 'react-native';

import { db } from '@/db/client';
import migrations from '@/db/migrations/migrations';
import { RemindersBridge } from '@/features/reminders/RemindersBridge';
import { UndoProvider } from '@/features/undo/UndoProvider';
import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';

export default function RootLayout() {
  const { success, error } = useMigrations(db, migrations);

  if (error) {
    return (
      <Screen title="Un problème est survenu">
        <StatusBar style="dark" />
        <Text style={styles.text}>
          Vos plantes n’ont pas pu être chargées. Fermez l’application et rouvrez-la ; si le
          problème continue, une mise à jour le corrigera.
        </Text>
        {/* Message de SQLite, en anglais : utile pour signaler le problème. */}
        <Text style={styles.detail}>Détail technique : {error.message}</Text>
      </Screen>
    );
  }
  if (!success) return null;

  return (
    <UndoProvider>
      {/* Fonds blancs : on impose des icônes sombres plutôt que de dépendre du réglage par défaut. */}
      <StatusBar style="dark" />
      <RemindersBridge />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="plants/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="plants/[id]/edit" options={{ presentation: 'modal' }} />
      </Stack>
    </UndoProvider>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 16, color: colors.text },
  detail: { fontSize: 13, color: colors.muted },
});
