import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { db } from '@/db/client';
import { filterPlants, selectPlantSummaries, type RoomFilter } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { events, infestations, plants, rooms, tasks } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { formatPlantCount } from '@/features/selection/messages';
import { SelectionBar } from '@/features/selection/SelectionBar';
import { useSelection } from '@/features/selection/use-selection';
import { useSpecies } from '@/features/species/use-species';
import { PlantCard } from '@/features/plants/PlantCard';
import { RoomFilterBar } from '@/features/plants/RoomFilterBar';
import { resumeLabel, useSeriesInProgress } from '@/features/series/use-series-in-progress';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { SearchField } from '@/ui/SearchField';
import { useTabBarSpace } from '@/ui/TabBar';
import { colors } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

export default function PlantsScreen() {
  const allPlants = useDatabaseQuery(
    () => selectPlantSummaries(db).all(),
    [plants, tasks, events, infestations],
  );
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const { speciesOf } = useSpecies();
  const [search, setSearch] = useState('');
  const [selectedRoom, setSelectedRoom] = useState<RoomFilter>('all');
  const today = useToday();
  const tabBarSpace = useTabBarSpace();
  const inProgress = useSeriesInProgress();
  const resume = inProgress && (
    <Link href="/plants/series" asChild>
      <Button label={resumeLabel(inProgress)} icon="play" variant="secondary" />
    </Link>
  );

  // Revient à « Toutes » si la pièce choisie a disparu.
  const room =
    typeof selectedRoom === 'object' && !allRooms.some((r) => r.id === selectedRoom.roomId)
      ? 'all'
      : selectedRoom;
  const visible = useMemo(
    () => filterPlants(allPlants, { room, search, speciesOf }),
    [allPlants, room, search, speciesOf],
  );
  const selection = useSelection(allPlants);
  const { selectedIds, active: selecting } = selection;
  // Une case vide complète la dernière ligne, pour garder des cartes de même largeur.
  const cells = visible.length % 2 === 1 ? [...visible, null] : visible;

  if (allPlants.length === 0) {
    return (
      <Screen title="Mes plantes">
        <View style={[styles.empty, { paddingBottom: tabBarSpace }]}>
          <Text style={styles.emptyText}>Aucune plante pour l’instant.</Text>
          <Link href="/plants/new" asChild>
            <Button label="Ajouter une plante" />
          </Link>
          {resume}
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      title={selecting ? formatPlantCount(selectedIds.length) : 'Mes plantes'}
      action={
        !selecting && (
          <Link href="/plants/new" asChild>
            <Button label="Ajouter" icon="plus" size="small" />
          </Link>
        )
      }
    >
      {!selecting && resume}
      <SearchField value={search} onChangeText={setSearch} placeholder="Rechercher une plante" />
      {allRooms.length > 0 && (
        <RoomFilterBar
          rooms={allRooms}
          showWithoutRoom={allPlants.some((plant) => plant.roomId === null)}
          value={room}
          onChange={setSelectedRoom}
        />
      )}
      <FlatList
        data={cells}
        keyExtractor={(plant) => plant?.id ?? 'filler'}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[styles.list, { paddingBottom: selecting ? 24 : tabBarSpace + 24 }]}
        keyboardShouldPersistTaps="handled"
        extraData={selection.ids}
        renderItem={({ item }) =>
          item ? (
            <PlantCard
              plant={item}
              today={today}
              selected={selecting ? selection.ids.has(item.id) : undefined}
              onSelect={() => selection.toggle(item.id)}
            />
          ) : (
            <View style={styles.filler} />
          )
        }
        ListEmptyComponent={<Text style={styles.emptyText}>Aucune plante ne correspond.</Text>}
      />
      {selecting && (
        <View style={{ marginBottom: tabBarSpace }}>
          <SelectionBar
            ids={selectedIds}
            onSelectAll={() => selection.addAll(visible.map((plant) => plant.id))}
            onDone={selection.clear}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 20 },
  row: { gap: 16 },
  filler: { flex: 1 },
  empty: { flex: 1, justifyContent: 'center', gap: 20 },
  emptyText: { fontSize: 16, color: colors.muted, textAlign: 'center' },
});
