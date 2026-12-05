import { StyleSheet, Text } from 'react-native';

import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';

export default function SettingsScreen() {
  return (
    <Screen title="Réglages">
      <Text style={styles.text}>La gestion des pièces arrive bientôt.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 16, color: colors.muted },
});
