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
import { HeaderLayout } from '@/ui/HeaderLayout';
import { Monty } from '@/ui/Monty';
import { SearchField } from '@/ui/SearchField';
import { useTabBarSpace } from '@/ui/TabBar';
import { colors, fonts, spacing } from '@/ui/theme';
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

  const addButton = (
    <Link href="/plants/new" asChild>
      <Button label="Ajouter" icon="plus" size="small" variant="onHeader" />
    </Link>
  );

  if (allPlants.length === 0) {
    return (
      <HeaderLayout title="Mes plantes">
        <View style={[styles.empty, { paddingBottom: tabBarSpace }]}>
          <Monty size={132} />
          <Text style={styles.emptyText}>Aucune plante pour l’instant.</Text>
          <Link href="/plants/new" asChild>
            <Button label="Ajouter une plante" icon="plus" />
          </Link>
          {resume}
        </View>
      </HeaderLayout>
    );
  }

  return (
    <HeaderLayout
      title={selecting ? formatPlantCount(selectedIds.length) : 'Mes plantes'}
      // Pendant une sélection, le titre compte les plantes choisies.
      subtitle={selecting ? undefined : formatPlantCount(allPlants.length)}
      action={!selecting && addButton}
    >
      <FlatList
        testID="plant-list"
        data={cells}
        // Activé par défaut sur Android : des cartes détachées puis rattachées ratent des appuis.
        removeClippedSubviews={false}
        // Ils défilent avec la liste, pour lui laisser la place pendant une sélection.
        ListHeaderComponent={
          <View style={styles.tools}>
            {!selecting && resume}
            <SearchField
              value={search}
              onChangeText={setSearch}
              placeholder="Rechercher une plante"
            />
            {allRooms.length > 0 && (
              <RoomFilterBar
                rooms={allRooms}
                showWithoutRoom={allPlants.some((plant) => plant.roomId === null)}
                value={room}
                onChange={setSelectedRoom}
              />
            )}
          </View>
        }
        keyExtractor={(plant) => plant?.id ?? 'filler'}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: selecting ? spacing.xl : tabBarSpace + spacing.xl },
        ]}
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
    </HeaderLayout>
  );
}

const styles = StyleSheet.create({
  tools: { gap: spacing.m, paddingTop: spacing.l },
  list: { gap: spacing.m },
  row: { gap: spacing.m },
  // La même bordure qu'une carte : sans elle, la dernière carte seule serait plus large.
  filler: { flex: 1, borderWidth: 3, borderColor: 'transparent' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.l },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.muted,
    textAlign: 'center',
  },
});
