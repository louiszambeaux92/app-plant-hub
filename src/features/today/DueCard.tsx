import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Day } from '@/domain/dates';
import { formatNextDue } from '@/features/plants/format';
import { colors } from '@/ui/theme';

interface Props {
  plant: PlantSummary;
  today: Day;
  onPress: () => void;
}

/** Carte d'une plante à voir : bordure et pastille d'arrosage, retard sans culpabiliser. */
export function DueCard({ plant, today, onPress }: Props) {
  const due = formatNextDue(plant.nextDue, today);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${plant.name}, ${due}`}
      accessibilityHint="Ouvre la vérification"
      style={styles.card}
    >
      <View style={styles.photo}>
        {/* Pastille provisoire, en attendant les icônes validées en SVG. */}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>💧</Text>
        </View>
      </View>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {plant.name}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {due}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: colors.waterBorder,
    borderRadius: 28,
    backgroundColor: colors.background,
  },
  photo: { aspectRatio: 1.2, backgroundColor: colors.soft },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.background,
    borderRadius: 999,
    backgroundColor: colors.waterSoft,
  },
  badgeText: { fontSize: 18 },
  text: { gap: 2, paddingHorizontal: 14, paddingVertical: 10 },
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  detail: { fontSize: 14, color: colors.muted },
});
