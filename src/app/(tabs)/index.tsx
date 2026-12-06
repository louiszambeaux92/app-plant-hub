import { StyleSheet, Text } from 'react-native';

import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';

export default function TodayScreen() {
  return (
    <Screen title="Aujourd’hui">
      <Text style={styles.text}>Le tableau de bord arrive à l’itération 4.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 16, color: colors.muted },
});
