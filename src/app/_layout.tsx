import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';

import { db } from '@/db/client';
import migrations from '@/db/migrations/migrations';
import { RemindersBridge } from '@/features/reminders/RemindersBridge';
import { UndoProvider } from '@/features/undo/UndoProvider';
import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';

// L'écran de démarrage reste affiché le temps de charger la police.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { success, error } = useMigrations(db, migrations);
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });
  // En cas d'échec, l'application s'ouvre avec la police du système.
  const fontsReady = fontsLoaded || fontError !== null;
  const ready = fontsReady && (success || error !== undefined);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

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
