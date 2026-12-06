import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Day } from '@/domain/dates';
import { colors } from '@/ui/theme';

import { formatLast } from './format';

export function PlantCard({ plant, today }: { plant: PlantSummary; today: Day }) {
  return (
    <Link href={{ pathname: '/plants/[id]', params: { id: plant.id } }} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={plant.name} style={styles.card}>
        <View style={styles.photo} />
        <Text style={styles.name} numberOfLines={1}>
          {plant.name}
        </Text>
        <Text style={styles.detail}>{formatLast('checked', plant.lastCheckedOn, today)}</Text>
        <Text style={styles.detail}>{formatLast('watered', plant.lastWateredOn, today)}</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: 2 },
  photo: { aspectRatio: 1, marginBottom: 6, borderRadius: 24, backgroundColor: colors.soft },
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  detail: { fontSize: 13, color: colors.muted },
});
