import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';

import { db } from '@/db/client';
import { selectPlantSummaries, type PlantSummary } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { events, infestations, plants, rooms, tasks } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { isFertilizerDue } from '@/domain/fertilizer';
import { groupDueByRoom, isDue, nextUpcomingDue } from '@/domain/today';
import { fertilizerStateOf } from '@/features/fertilizer/fertilizer-state';
import { ReportPestSheet } from '@/features/pests/ReportPestSheet';
import { formatNextDue } from '@/features/plants/format';
import { formatPlantCount } from '@/features/selection/messages';
import { SelectionBar } from '@/features/selection/SelectionBar';
import { useSelection } from '@/features/selection/use-selection';
import { RoomSection } from '@/features/today/RoomSection';
import { formatRoomProgress, formatRoundSummary, isNoted } from '@/features/today/round';
import { RoundBar } from '@/features/today/RoundBar';
import { useRound } from '@/features/today/use-round';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { HeaderLayout } from '@/ui/HeaderLayout';
import { Monty } from '@/ui/Monty';
import { useTabBarSpace } from '@/ui/TabBar';
import { colors, fonts, spacing } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

export default function TodayScreen() {
  const allPlants = useDatabaseQuery(
    () => selectPlantSummaries(db).all(),
    [plants, tasks, events, infestations],
  );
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
  // Parmi les plantes à voir, celles à arroser, à nourrir en même temps, et à traiter.
  const needsWater = (plant: PlantSummary) => isDue(plant.nextDue, today);
  const needsFeeding = (plant: PlantSummary) =>
    needsWater(plant) && isFertilizerDue(fertilizerStateOf(plant), today);
  const needsCare = (plant: PlantSummary) => isDue(plant.treatmentNextDue, today);
  const countDue = (matches: (plant: PlantSummary) => boolean) =>
    dueGroups.reduce((total, group) => total + group.plants.filter(matches).length, 0);
  const feedingCount = countDue(needsFeeding);
  const careCount = countDue(needsCare);
  const [filter, setFilter] = useState<'all' | 'feeding' | 'care'>('all');
  // Un filtre tombe de lui-même quand plus rien ne lui répond, et ne revient pas seul.
  if ((filter === 'feeding' && feedingCount === 0) || (filter === 'care' && careCount === 0)) {
    setFilter('all');
  }
  const shownFilter = round.groups ? 'all' : filter;
  const shownGroups =
    shownFilter === 'all'
      ? groups
      : groups
          .map((group) => ({
            ...group,
            plants: group.plants.filter(shownFilter === 'care' ? needsCare : needsFeeding),
          }))
          .filter((group) => group.plants.length > 0);
  const dueCount = dueGroups.reduce((total, group) => total + group.plants.length, 0);
  const roomName = (roomId: string | null) =>
    allRooms.find((room) => room.id === roomId)?.name ?? 'Sans pièce';

  // La tournée va pièce par pièce : seule la pièce en cours s'affiche.
  const stepIndex = Math.min(round.step, groups.length - 1);
  const current = round.groups ? groups[stepIndex] : undefined;
  const isLast = stepIndex >= groups.length - 1;
  // Une plante supprimée en cours de tournée n'entre plus dans le bilan.
  const doneMarks = [...round.marks].flatMap(([id, mark]) => (byId.has(id) ? [mark] : []));
  const doneCare = [...round.careMarks].flatMap(([id, mark]) => (byId.has(id) ? [mark] : []));
  // Ce qui est prévu : figé au départ de la tournée, sinon d'après les échéances du moment.
  const planned = round.groups
    ? {
        waterIds: round.groups.flatMap((group) => group.waterIds),
        // Une infestation clôturée en cours de route ne bloque pas la tournée.
        careIds: round.groups
          .flatMap((group) => group.careIds)
          .filter((id) => byId.get(id)?.pest || round.careMarks.has(id)),
      }
    : {
        waterIds: allPlants.filter(needsWater).map((plant) => plant.id),
        careIds: allPlants.filter(needsCare).map((plant) => plant.id),
      };
  const noted = (plant: PlantSummary) => isNoted(plant.id, planned, round.marks, round.careMarks);
  const roundDone = round.groups !== null && (round.finished || groups.length === 0);

  // Plante dont on signale un nuisible pendant la tournée.
  const [reportingId, setReportingId] = useState<string | null>(null);
  const reporting = reportingId === null ? undefined : byId.get(reportingId);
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
        waterIds: group.plants.filter(needsWater).map((plant) => plant.id),
        careIds: group.plants.filter(needsCare).map((plant) => plant.id),
      })),
    );
  };
  const onPress = (plant: PlantSummary) => {
    if (selecting) selection.toggle(plant.id);
    else router.navigate({ pathname: '/plants/[id]/check', params: { id: plant.id } });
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
  const { stop, prune } = round;
  // De retour d'une fiche, une action a pu y être annulée.
  useFocusEffect(prune);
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

  const tabBarSpace = useTabBarSpace();
  const addButton = (
    <Link href="/plants/new" asChild>
      <Button label="Ajouter" icon="plus" size="small" variant="onHeader" />
    </Link>
  );
  const emptySpace = { paddingBottom: tabBarSpace };

  if (allPlants.length === 0) {
    return (
      <HeaderLayout title="Aujourd’hui">
        <View style={[styles.empty, emptySpace]}>
          <Monty size={132} />
          <Text style={styles.emptyText}>
            Ajoutez vos plantes : celles à aller voir s’afficheront ici.
          </Text>
          <Link href="/plants/new" asChild>
            <Button label="Ajouter une plante" />
          </Link>
        </View>
      </HeaderLayout>
    );
  }

  if (!inRound && dueCount === 0) {
    const next = nextUpcomingDue(allPlants, today);
    return (
      <HeaderLayout title="Aujourd’hui" action={addButton}>
        <View style={[styles.empty, emptySpace]}>
          <Monty size={132} />
          <Text style={styles.emptyTitle}>Tout le monde est à jour.</Text>
          <Text style={styles.emptyText}>
            {next ? formatNextDue(next, today) : 'Aucun rappel prévu.'}
          </Text>
        </View>
      </HeaderLayout>
    );
  }

  if (roundDone) {
    return (
      <HeaderLayout title="Aujourd’hui" action={addButton}>
        <View style={[styles.empty, emptySpace]}>
          <Monty size={132} />
          <Text style={styles.emptyTitle}>Tournée terminée</Text>
          <Text style={styles.emptyText}>{formatRoundSummary(doneMarks, 0, doneCare)}.</Text>
          <Button label="Retour à Aujourd’hui" onPress={round.stop} />
        </View>
      </HeaderLayout>
    );
  }

  const waiting = dueCount === 1 ? '1 plante vous attend' : `${dueCount} plantes vous attendent`;

  return (
    <HeaderLayout
      title={selecting ? formatPlantCount(selectedIds.length) : 'Aujourd’hui'}
      subtitle={
        inRound
          ? current
            ? `Pièce ${stepIndex + 1} sur ${groups.length}`
            : undefined
          : // Pendant une sélection, le titre compte les plantes choisies.
            selecting
            ? undefined
            : waiting
      }
      subtitleIsHeading={inRound}
      action={!selecting && addButton}
      mainAction={
        !inRound &&
        !selecting && (
          <Button
            label="Commencer mes vérifications"
            icon="arrowRight"
            size="small"
            variant="accent"
            onPress={startRound}
          />
        )
      }
      // Pendant la tournée, l’en-tête est trop bas : Monty recouvrirait « Ajouter ».
      perched={!inRound}
    >
      <ScrollView
        key={stepIndex}
        contentContainerStyle={[
          styles.content,
          // Les barres du bas prennent déjà la place de la barre d’onglets.
          { paddingBottom: selecting || inRound ? 96 : tabBarSpace + 96 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {!inRound && (
          <View style={styles.counters}>
            <Chip
              icon="search"
              label="À vérifier"
              count={dueCount}
              tone="due"
              selected={shownFilter === 'all'}
              onPress={() => setFilter('all')}
            />
            {feedingCount > 0 && (
              <Chip
                icon="flask"
                label="Engrais"
                count={feedingCount}
                tone="feed"
                selected={shownFilter === 'feeding'}
                onPress={() => setFilter('feeding')}
              />
            )}
            {careCount > 0 && (
              <Chip
                icon="bug"
                label="Soin"
                count={careCount}
                tone="pest"
                selected={shownFilter === 'care'}
                onPress={() => setFilter('care')}
              />
            )}
          </View>
        )}
        {(inRound ? (current ? [current] : []) : shownGroups).map((group) => (
          <RoomSection
            key={group.roomId ?? 'none'}
            title={roomName(group.roomId)}
            progress={
              inRound
                ? formatRoomProgress(group.plants.filter(noted).length, group.plants.length)
                : undefined
            }
            plants={group.plants}
            today={today}
            marks={inRound ? round.marks : null}
            careMarks={round.careMarks}
            planned={planned}
            selectedIds={selecting ? selection.ids : null}
            onPress={onPress}
            onLongPress={(plant) => selection.toggle(plant.id)}
            onWater={(plant) => round.toggle(plant, 'watered')}
            onFertilize={(plant) => round.toggle(plant, 'fertilized')}
            onSkip={(plant) => round.toggle(plant, 'checked')}
            onTreat={(plant) => round.toggleCare(plant, 'treated')}
            onCareLater={(plant) => round.toggleCare(plant, 'postponed')}
            onReportPest={(plant) => setReportingId(plant.id)}
          />
        ))}
      </ScrollView>
      {reporting && (
        <ReportPestSheet
          plant={reporting}
          onReported={() => round.addCare(reporting.id)}
          onClose={() => setReportingId(null)}
        />
      )}
      {selecting && (
        <View style={{ marginBottom: tabBarSpace }}>
          <SelectionBar
            ids={selectedIds}
            onSelectAll={() =>
              // Toutes les plantes à voir, même masquées par un filtre.
              selection.addAll(dueGroups.flatMap((group) => group.plants.map((plant) => plant.id)))
            }
            onDone={selection.clear}
          />
        </View>
      )}
      {inRound && current && (
        <View style={[styles.roundBar, { marginBottom: tabBarSpace }]}>
          <RoundBar
            isLast={isLast}
            canContinue={current.plants.every(noted)}
            onNext={isLast ? round.finish : round.next}
            onQuit={round.stop}
          />
        </View>
      )}
    </HeaderLayout>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.l, paddingTop: spacing.l },
  counters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  // Toute la largeur, malgré la marge de la feuille.
  roundBar: { marginHorizontal: -spacing.l },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.l },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.text, textAlign: 'center' },
  emptyText: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted, textAlign: 'center' },
});
