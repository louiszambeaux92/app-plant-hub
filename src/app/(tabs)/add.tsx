import { StyleSheet, Text } from 'react-native';

import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';

export default function AddScreen() {
  return (
    <Screen title="Ajouter">
      <Text style={styles.text}>L’ajout d’une plante arrive bientôt.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 16, color: colors.muted },
});
