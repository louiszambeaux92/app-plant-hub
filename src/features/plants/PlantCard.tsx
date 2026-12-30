import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Day } from '@/domain/dates';
import { isFertilizerDue } from '@/domain/fertilizer';
import { isDue } from '@/domain/today';
import { fertilizerStateOf } from '@/features/fertilizer/fertilizer-state';
import { PlantPhoto } from '@/features/photos/PlantPhoto';
import { SelectedMark } from '@/features/selection/SelectedMark';
import { CareBadge, type CareKind } from '@/ui/CareBadge';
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

/** Ce que la plante attend, avec la pastille et ce que lit le lecteur d'écran. */
function statusOf(plant: PlantSummary, today: Day) {
  return [
    isDue(plant.nextDue, today) && { kind: 'due' as CareKind, label: 'à vérifier' },
    // Sans rappel d'arrosage, l'engrais n'est jamais proposé.
    plant.intervalDays !== null &&
      isFertilizerDue(fertilizerStateOf(plant), today) && {
        kind: 'feed' as CareKind,
        label: 'engrais prévu',
      },
    plant.pest !== null && { kind: 'pest' as CareKind, label: `infestée : ${plant.pest}` },
  ].filter((status) => status !== false);
}

export function PlantCard({ plant, today, selected, onSelect }: Props) {
  const selecting = selected !== undefined;
  const statuses = statusOf(plant, today);
  const spoken = [plant.name, ...statuses.map((status) => status.label)].join(', ');
  const body = (
    <>
      <PlantPhoto path={plant.photoPath} style={styles.photo}>
        <View style={styles.badges}>
          {statuses.map(({ kind, label }) => (
            <CareBadge key={label} kind={kind} size={36} />
          ))}
        </View>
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
        accessibilityLabel={spoken}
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
        accessibilityLabel={spoken}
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
  badges: { position: 'absolute', top: 8, right: 8, gap: 6 },
});
