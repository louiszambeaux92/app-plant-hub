import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Day } from '@/domain/dates';
import { PlantPhoto } from '@/features/photos/PlantPhoto';
import { SelectedMark } from '@/features/selection/SelectedMark';
import { colors } from '@/ui/theme';

import { formatLast } from './format';

interface Props {
  plant: PlantSummary;
  today: Day;
  /** Défini pendant une sélection : un appui coche la plante au lieu d'ouvrir sa fiche. */
  selected?: boolean;
  /** Appui pendant une sélection, ou appui long pour la commencer. */
  onSelect?: () => void;
}

export function PlantCard({ plant, today, selected, onSelect }: Props) {
  const selecting = selected !== undefined;
  const body = (
    <>
      <PlantPhoto path={plant.photoPath} style={styles.photo}>
        {selecting && <SelectedMark selected={selected} />}
      </PlantPhoto>
      <Text style={styles.name} numberOfLines={1}>
        {plant.name}
      </Text>
      <Text style={styles.detail}>{formatLast('checked', plant.lastCheckedOn, today)}</Text>
      <Text style={styles.detail}>{formatLast('watered', plant.lastWateredOn, today)}</Text>
    </>
  );

  if (selecting) {
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={plant.name}
        onPress={onSelect}
        style={styles.card}
      >
        {body}
      </Pressable>
    );
  }
  return (
    <Link href={{ pathname: '/plants/[id]', params: { id: plant.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={plant.name}
        accessibilityHint="Ouvre la fiche ; appui long pour sélectionner"
        onLongPress={onSelect}
        style={styles.card}
      >
        {body}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: 2 },
  photo: { aspectRatio: 1, marginBottom: 6, borderRadius: 24 },
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  detail: { fontSize: 13, color: colors.muted },
});
