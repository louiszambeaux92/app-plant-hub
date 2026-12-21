import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';

import { recordActions } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { selectPlantSummaries, type PlantSummary } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { events, plants, rooms, tasks } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { toDay } from '@/domain/dates';
import { groupDueByRoom, isDue, nextUpcomingDue } from '@/domain/today';
import { formatNextDue } from '@/features/plants/format';
import { actionMessage } from '@/features/today/messages';
import { RoomSection } from '@/features/today/RoomSection';
import { formatRoundSummary } from '@/features/today/round';
import { RoundBar } from '@/features/today/RoundBar';
import { useRound } from '@/features/today/use-round';
import { postpone } from '@/features/today/CheckPanel';
import { useAnnounceUndo } from '@/features/undo/UndoProvider';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

export default function TodayScreen() {
  const allPlants = useDatabaseQuery(() => selectPlantSummaries(db).all(), [plants, tasks, events]);
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const today = useToday();
  const announce = useAnnounceUndo();
  const round = useRound();
  // Un second appui sur « Reporter à demain » avant le rendu suivant reporterait deux fois.
  const postponing = useRef(false);

  const dueGroups = useMemo(
    () =>
      groupDueByRoom(
        allPlants,
        allRooms.map((room) => room.id),
        today,
      ),
    [allPlants, allRooms, today],
  );
  const byId = useMemo(() => new Map(allPlants.map((plant) => [plant.id, plant])), [allPlants]);

  // Pendant la tournée, les plantes du départ restent affichées, même notées (une plante
  // supprimée entre-temps disparaît). Sinon, les plantes à voir.
  const groups = round.groups
    ? round.groups
        .map((group) => ({
          roomId: group.roomId,
          plants: group.plantIds.flatMap((id) => byId.get(id) ?? []),
        }))
        .filter((group) => group.plants.length > 0)
    : dueGroups;
  const dueCount = dueGroups.reduce((total, group) => total + group.plants.length, 0);
  const roomName = (roomId: string | null) =>
    allRooms.find((room) => room.id === roomId)?.name ?? 'Sans pièce';

  // Pas vues : ni notées pendant la tournée, ni traitées ailleurs entre-temps.
  const unseen = groups
    .flatMap((group) => group.plants)
    .filter((plant) => !round.marks.has(plant.id) && isDue(plant.nextDue, today));

  const startRound = () => {
    postponing.current = false;
    round.start(
      dueGroups.map((group) => ({
        roomId: group.roomId,
        plantIds: group.plants.map((plant) => plant.id),
      })),
    );
  };
  const onPress = (plant: PlantSummary) =>
    round.groups
      ? round.toggle(plant, 'watered')
      : router.push({ pathname: '/plants/[id]/check', params: { id: plant.id } });
  const onLongPress = () => {
    if (!round.groups) startRound();
  };

  const postponeUnseen = () => {
    if (postponing.current) return;
    const todo = unseen.flatMap((plant) =>
      plant.wateringTaskId ? [{ name: plant.name, taskId: plant.wateringTaskId }] : [],
    );
    postponing.current = true;
    if (todo.length > 0) {
      let eventIds: string[];
      try {
        eventIds = recordActions(
          db,
          context,
          todo.map((plant) => plant.taskId),
          postpone,
          toDay(new Date()),
        );
      } catch (error) {
        // Rien n'est écrit (une seule transaction) : on peut réessayer.
        postponing.current = false;
        throw error;
      }
      announce(
        actionMessage(
          postpone,
          todo.map((plant) => plant.name),
        ),
        eventIds,
      );
    }
    round.stop();
  };

  // Un appui sur la notification du jour ouvre l'écran avec ?tournee=1 : la tournée démarre.
  const { tournee } = useLocalSearchParams<{ tournee?: string }>();
  useEffect(() => {
    if (tournee !== '1') return;
    router.setParams({ tournee: undefined });
    if (!round.groups && dueCount > 0) startRound();
    // Seul le paramètre déclenche : la tournée ne repart pas quand les plantes changent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tournee]);

  // Le bouton retour d'Android ferme la tournée (les plantes pas vues restent à voir),
  // seulement quand cet onglet est affiché.
  const inRound = round.groups !== null;
  const { stop } = round;
  useFocusEffect(
    useCallback(() => {
      if (!inRound) return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        stop();
        return true;
      });
      return () => subscription.remove();
    }, [inRound, stop]),
  );

  const addButton = (
    <Link href="/plants/new" asChild>
      <Button label="+ Ajouter" size="small" />
    </Link>
  );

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

  if (!inRound && dueCount === 0) {
    const next = nextUpcomingDue(allPlants, today);
    return (
      <Screen title="Aujourd’hui" action={addButton}>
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
    <Screen title="Aujourd’hui" action={addButton}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Coucou, les plantes !</Text>
          <Text style={styles.bannerText}>
            {dueCount === 0
              ? 'Plus personne ne vous attend'
              : dueCount === 1
                ? 'Une d’entre elles vous attend'
                : `${dueCount} d’entre elles vous attendent`}
          </Text>
          <View style={styles.bannerFooter}>
            <View style={styles.counter}>
              <Text style={styles.counterText}>👁 À voir {dueCount}</Text>
            </View>
            {!inRound && <Button label="Faire la tournée" size="small" onPress={startRound} />}
          </View>
        </View>
        {groups.map((group) => (
          <RoomSection
            key={group.roomId ?? 'none'}
            title={roomName(group.roomId)}
            plants={group.plants}
            today={today}
            marks={inRound ? round.marks : null}
            onPress={onPress}
            onLongPress={onLongPress}
            onSkip={(plant) => round.toggle(plant, 'checked')}
            onWaterAll={() => round.waterAll(group.plants)}
          />
        ))}
      </ScrollView>
      {inRound && (
        <View style={styles.roundBar}>
          <RoundBar
            summary={formatRoundSummary(round.marks.values(), unseen.length)}
            unseen={unseen.length}
            onPostponeUnseen={postponeUnseen}
            onClose={round.stop}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Marge du bas : place pour le bandeau d'annulation.
  content: { gap: 24, paddingBottom: 96 },
  banner: { gap: 6, padding: 20, borderRadius: 32, backgroundColor: colors.soft },
  bannerTitle: { fontSize: 24, fontWeight: '800', color: colors.text },
  bannerText: { fontSize: 16, fontWeight: '700', color: colors.text },
  bannerFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  counter: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.dueSoft,
  },
  counterText: { fontSize: 16, fontWeight: '800', color: colors.due },
  // Toute la largeur, malgré la marge de Screen.
  roundBar: { marginHorizontal: -16 },
  empty: { flex: 1, justifyContent: 'center', gap: 20 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center' },
  emptyText: { fontSize: 16, color: colors.muted, textAlign: 'center' },
});
