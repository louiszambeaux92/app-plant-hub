import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/ui/theme';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        Coucou, les plantes !
      </Text>
      <Text style={styles.subtitle}>Canopals est prêt à pousser.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 24,
    backgroundColor: colors.background,
  },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 16, color: colors.primary },
});
