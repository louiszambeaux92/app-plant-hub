import { StyleSheet, Text, View } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Day } from '@/domain/dates';
import { colors, fonts } from '@/ui/theme';

import { DueCard } from './DueCard';
import type { CareMark, Mark, RoundGroup } from './round';

interface Props {
  title: string;
  /** Pendant la tournée : « 2 sur 5 notées ». */
  progress?: string;
  plants: PlantSummary[];
  today: Day;
  /** null : hors tournée. */
  marks: ReadonlyMap<string, Mark> | null;
  careMarks: ReadonlyMap<string, CareMark>;
  /** Ce qui est prévu pour chaque plante : figé pendant la tournée. */
  planned: Pick<RoundGroup, 'waterIds' | 'careIds'>;
  /** Plantes choisies pendant une sélection ; null : pas de sélection. */
  selectedIds: ReadonlySet<string> | null;
  onPress: (plant: PlantSummary) => void;
  onLongPress: (plant: PlantSummary) => void;
  onWater: (plant: PlantSummary) => void;
  onFertilize: (plant: PlantSummary) => void;
  onSkip: (plant: PlantSummary) => void;
  onTreat: (plant: PlantSummary) => void;
  onCareLater: (plant: PlantSummary) => void;
  onReportPest: (plant: PlantSummary) => void;
}

/** Plantes à voir d'une pièce, en grille à 2 colonnes. */
export function RoomSection({
  title,
  progress,
  plants,
  today,
  marks,
  careMarks,
  planned,
  selectedIds,
  ...handlers
}: Props) {
  // Une case vide complète la dernière ligne, pour garder des cartes de même largeur.
  const cells = plants.length % 2 === 1 ? [...plants, null] : plants;
  const rows = Array.from({ length: cells.length / 2 }, (_, i) => cells.slice(2 * i, 2 * i + 2));

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {progress && (
          <Text accessibilityLiveRegion="polite" style={styles.progress}>
            {progress}
          </Text>
        )}
      </View>
      {rows.map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map((plant, column) =>
            plant ? (
              <DueCard
                key={plant.id}
                plant={plant}
                today={today}
                mark={marks ? (marks.get(plant.id) ?? null) : undefined}
                careMark={careMarks.get(plant.id) ?? null}
                water={planned.waterIds.includes(plant.id)}
                care={planned.careIds.includes(plant.id)}
                selected={selectedIds ? selectedIds.has(plant.id) : undefined}
                onPress={() => handlers.onPress(plant)}
                onLongPress={() => handlers.onLongPress(plant)}
                onWater={() => handlers.onWater(plant)}
                onFertilize={() => handlers.onFertilize(plant)}
                onSkip={() => handlers.onSkip(plant)}
                onTreat={() => handlers.onTreat(plant)}
                onCareLater={() => handlers.onCareLater(plant)}
                onReportPest={() => handlers.onReportPest(plant)}
              />
            ) : (
              <View key={`filler-${column}`} style={styles.filler} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 44,
  },
  title: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  progress: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  row: { flexDirection: 'row', gap: 12 },
  filler: { flex: 1 },
});
