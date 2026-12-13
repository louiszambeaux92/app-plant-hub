import { StyleSheet, Text, View } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Day } from '@/domain/dates';
import { Button } from '@/ui/Button';
import { colors } from '@/ui/theme';

import { DueCard } from './DueCard';
import type { Mark } from './round';

interface Props {
  title: string;
  plants: PlantSummary[];
  today: Day;
  /** null : hors tournée. */
  marks: ReadonlyMap<string, Mark> | null;
  onPress: (plant: PlantSummary) => void;
  onLongPress: (plant: PlantSummary) => void;
  onSkip: (plant: PlantSummary) => void;
  /** Pendant la tournée : arrose les plantes pas encore notées de la pièce. */
  onWaterAll: () => void;
}

/** Plantes à voir d'une pièce, en grille à 2 colonnes. */
export function RoomSection({ title, plants, today, marks, ...handlers }: Props) {
  const someLeft = marks !== null && plants.some((plant) => !marks.has(plant.id));
  // Une case vide complète la dernière ligne, pour garder des cartes de même largeur.
  const cells = plants.length % 2 === 1 ? [...plants, null] : plants;
  const rows = Array.from({ length: cells.length / 2 }, (_, i) => cells.slice(2 * i, 2 * i + 2));

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {someLeft && (
          <Button
            label="Toutes arrosées"
            accessibilityLabel={`Noter arrosées toutes les plantes de ${title}`}
            size="small"
            variant="secondary"
            onPress={handlers.onWaterAll}
          />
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
                onPress={() => handlers.onPress(plant)}
                onLongPress={() => handlers.onLongPress(plant)}
                onSkip={() => handlers.onSkip(plant)}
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
  title: { flexShrink: 1, fontSize: 20, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', gap: 16 },
  filler: { flex: 1 },
});
