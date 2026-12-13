import { Link, router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { db } from '@/db/client';
import { selectPlantSummaries, type PlantSummary } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { events, plants, rooms, tasks } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { groupDueByRoom, nextUpcomingDue } from '@/domain/today';
import { formatNextDue } from '@/features/plants/format';
import { DueCard } from '@/features/today/DueCard';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

export default function TodayScreen() {
  const allPlants = useDatabaseQuery(() => selectPlantSummaries(db).all(), [plants, tasks, events]);
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const today = useToday();

  const groups = useMemo(
    () =>
      groupDueByRoom(
        allPlants,
        allRooms.map((room) => room.id),
        today,
      ),
    [allPlants, allRooms, today],
  );
  const dueCount = groups.reduce((total, group) => total + group.plants.length, 0);
  const roomName = (roomId: string | null) =>
    allRooms.find((room) => room.id === roomId)?.name ?? 'Sans pièce';
  const check = (plant: PlantSummary) =>
    router.push({ pathname: '/plants/[id]/check', params: { id: plant.id } });

  if (allPlants.length === 0) {
    return (
      <Screen title="Aujourd’hui">
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            Ajoutez vos plantes : celles à aller voir s’afficheront ici.
          </Text>
          <Link href="/plants/new" asChild>
            <Button label="Ajouter une plante" />
          </Link>
        </View>
      </Screen>
    );
  }

  if (dueCount === 0) {
    const next = nextUpcomingDue(allPlants, today);
    return (
      <Screen title="Aujourd’hui">
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Tout le monde est à jour.</Text>
          <Text style={styles.emptyText}>
            {next ? formatNextDue(next, today) : 'Aucun rappel prévu.'}
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen title="Aujourd’hui">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Coucou, les plantes !</Text>
          <Text style={styles.bannerText}>
            {dueCount === 1
              ? 'Une d’entre elles vous attend'
              : `${dueCount} d’entre elles vous attendent`}
          </Text>
          <View style={styles.counter}>
            <Text style={styles.counterText}>💧 Arrosage {dueCount}</Text>
          </View>
        </View>
        {groups.map((group) => {
          // Une case vide complète la dernière ligne, pour garder des cartes de même largeur.
          const cells = group.plants.length % 2 === 1 ? [...group.plants, null] : group.plants;
          const rows = Array.from({ length: cells.length / 2 }, (_, i) =>
            cells.slice(2 * i, 2 * i + 2),
          );
          return (
            <View key={group.roomId ?? 'none'} style={styles.group}>
              <Text accessibilityRole="header" style={styles.room}>
                {roomName(group.roomId)}
              </Text>
              {rows.map((row, index) => (
                <View key={index} style={styles.row}>
                  {row.map((plant, column) =>
                    plant ? (
                      <DueCard
                        key={plant.id}
                        plant={plant}
                        today={today}
                        onPress={() => check(plant)}
                      />
                    ) : (
                      <View key={`filler-${column}`} style={styles.filler} />
                    ),
                  )}
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Marge du bas : place pour le bandeau d'annulation.
  content: { gap: 24, paddingBottom: 96 },
  banner: { gap: 6, padding: 20, borderRadius: 32, backgroundColor: colors.soft },
  bannerTitle: { fontSize: 24, fontWeight: '800', color: colors.text },
  bannerText: { fontSize: 16, fontWeight: '700', color: colors.text },
  counter: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.waterSoft,
  },
  counterText: { fontSize: 16, fontWeight: '800', color: colors.water },
  group: { gap: 12 },
  room: { fontSize: 20, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', gap: 16 },
  filler: { flex: 1 },
  empty: { flex: 1, justifyContent: 'center', gap: 20 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center' },
  emptyText: { fontSize: 16, color: colors.muted, textAlign: 'center' },
});
