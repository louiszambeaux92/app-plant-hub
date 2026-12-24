import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';

import { db } from '@/db/client';
import { selectPlantSummaries, type PlantSummary } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { events, plants, rooms, tasks } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { isFertilizerDue } from '@/domain/fertilizer';
import { groupDueByRoom, nextUpcomingDue } from '@/domain/today';
import { fertilizerStateOf } from '@/features/fertilizer/fertilizer-state';
import { formatNextDue } from '@/features/plants/format';
import { formatPlantCount } from '@/features/selection/messages';
import { SelectionBar } from '@/features/selection/SelectionBar';
import { useSelection } from '@/features/selection/use-selection';
import { RoomSection } from '@/features/today/RoomSection';
import { allMarked, formatRoomProgress, formatRoundSummary } from '@/features/today/round';
import { RoundBar } from '@/features/today/RoundBar';
import { useRound } from '@/features/today/use-round';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

export default function TodayScreen() {
  const allPlants = useDatabaseQuery(() => selectPlantSummaries(db).all(), [plants, tasks, events]);
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const today = useToday();
  const round = useRound();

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
  // Parmi les plantes à voir, celles qui attendent aussi de l'engrais.
  const needsFeeding = (plant: PlantSummary) => isFertilizerDue(fertilizerStateOf(plant), today);
  const feedingCount = dueGroups.reduce(
    (total, group) => total + group.plants.filter(needsFeeding).length,
    0,
  );
  const [feedingOnly, setFeedingOnly] = useState(false);
  // Le filtre tombe de lui-même quand plus aucune plante n'attend d'engrais, et ne revient pas seul.
  if (feedingOnly && feedingCount === 0) setFeedingOnly(false);
  const filtered = feedingOnly && !round.groups;
  const shownGroups = filtered
    ? groups
        .map((group) => ({ ...group, plants: group.plants.filter(needsFeeding) }))
        .filter((group) => group.plants.length > 0)
    : groups;
  const dueCount = dueGroups.reduce((total, group) => total + group.plants.length, 0);
  const roomName = (roomId: string | null) =>
    allRooms.find((room) => room.id === roomId)?.name ?? 'Sans pièce';

  // La tournée va pièce par pièce : seule la pièce en cours s'affiche.
  const stepIndex = Math.min(round.step, groups.length - 1);
  const current = round.groups ? groups[stepIndex] : undefined;
  const isLast = stepIndex >= groups.length - 1;
  // Une plante supprimée en cours de tournée n'entre plus dans le bilan.
  const doneMarks = [...round.marks].flatMap(([id, mark]) => (byId.has(id) ? [mark] : []));
  const roundDone = round.groups !== null && (round.finished || groups.length === 0);

  const selection = useSelection(allPlants);
  const { selectedIds } = selection;
  const selecting = selection.active && !round.groups;
  // Plus rien à voir : la sélection n'a plus d'écran, elle tombe.
  if (selection.active && dueCount === 0) selection.clear();

  const startRound = () => {
    selection.clear();
    round.start(
      dueGroups.map((group) => ({
        roomId: group.roomId,
        plantIds: group.plants.map((plant) => plant.id),
      })),
    );
  };
  const onPress = (plant: PlantSummary) => {
    if (selecting) selection.toggle(plant.id);
    else router.push({ pathname: '/plants/[id]/check', params: { id: plant.id } });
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

  if (roundDone) {
    return (
      <Screen title="Aujourd’hui" action={addButton}>
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Tournée terminée</Text>
          <Text style={styles.emptyText}>{formatRoundSummary(doneMarks, 0)}.</Text>
          <Button label="Retour à Aujourd’hui" onPress={round.stop} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      title={selecting ? formatPlantCount(selectedIds.length) : 'Aujourd’hui'}
      action={!selecting && addButton}
    >
      <ScrollView
        key={stepIndex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {!inRound && (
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
              <View style={styles.counters}>
                <Chip
                  label={`👁 À voir ${dueCount}`}
                  selected={!filtered}
                  onPress={() => setFeedingOnly(false)}
                />
                {feedingCount > 0 && (
                  <Chip
                    label={`🧪 Engrais ${feedingCount}`}
                    selected={filtered}
                    onPress={() => setFeedingOnly(true)}
                  />
                )}
              </View>
              {!selecting && (
                <Button label="Commencer mes vérifications" size="small" onPress={startRound} />
              )}
            </View>
          </View>
        )}
        {inRound && current && (
          <Text accessibilityRole="header" style={styles.step}>
            Pièce {stepIndex + 1} sur {groups.length}
          </Text>
        )}
        {(inRound ? (current ? [current] : []) : shownGroups).map((group) => (
          <RoomSection
            key={group.roomId ?? 'none'}
            title={roomName(group.roomId)}
            progress={
              inRound
                ? formatRoomProgress(
                    group.plants.filter((plant) => round.marks.has(plant.id)).length,
                    group.plants.length,
                  )
                : undefined
            }
            plants={group.plants}
            today={today}
            marks={inRound ? round.marks : null}
            selectedIds={selecting ? selection.ids : null}
            onPress={onPress}
            onLongPress={(plant) => selection.toggle(plant.id)}
            onWater={(plant) => round.toggle(plant, 'watered')}
            onFertilize={(plant) => round.toggle(plant, 'fertilized')}
            onSkip={(plant) => round.toggle(plant, 'checked')}
          />
        ))}
      </ScrollView>
      {selecting && (
        <SelectionBar
          ids={selectedIds}
          onSelectAll={() =>
            // Toutes les plantes à voir, même masquées par le filtre « Engrais ».
            selection.addAll(dueGroups.flatMap((group) => group.plants.map((plant) => plant.id)))
          }
          onDone={selection.clear}
        />
      )}
      {inRound && current && (
        <View style={styles.roundBar}>
          <RoundBar
            isLast={isLast}
            canContinue={allMarked(
              current.plants.map((plant) => plant.id),
              round.marks,
            )}
            onNext={isLast ? round.finish : round.next}
            onQuit={round.stop}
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
  counters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  step: { fontSize: 15, fontWeight: '800', color: colors.muted },
  // Toute la largeur, malgré la marge de Screen.
  roundBar: { marginHorizontal: -16 },
  empty: { flex: 1, justifyContent: 'center', gap: 20 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center' },
  emptyText: { fontSize: 16, color: colors.muted, textAlign: 'center' },
});
