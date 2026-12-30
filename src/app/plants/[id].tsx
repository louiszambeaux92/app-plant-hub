import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  listGesture,
  listHistory,
  recordAction,
  undoGesture,
  type HistoryEntry,
} from '@/db/care-repository';
import { context, db } from '@/db/client';
import { recordFertilizedWatering, type Feeding } from '@/db/fertilizer-repository';
import { listInfestations } from '@/db/infestation-repository';
import { deletePlant, getPlant, type PlantSummary } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { events, infestations, plants, rooms, tasks } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { toDay } from '@/domain/dates';
import {
  formatAction,
  formatDay,
  formatInterval,
  formatLast,
  formatNextDue,
} from '@/features/plants/format';
import { FertilizerSection } from '@/features/fertilizer/FertilizerSection';
import { PestSection } from '@/features/pests/PestSection';
import { deletePhotoFile } from '@/features/photos/photo-storage';
import { PlantPhoto } from '@/features/photos/PlantPhoto';
import { HistoryList } from '@/features/plants/HistoryList';
import { useSpecies } from '@/features/species/use-species';
import { actionMessage, fertilizedMessage } from '@/features/today/messages';
import { useAnnounceUndo } from '@/features/undo/UndoProvider';
import { ReportPestSheet } from '@/features/pests/ReportPestSheet';
import { Button } from '@/ui/Button';
import { Card, cardText } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { LightStatusBar } from '@/ui/LightStatusBar';
import { Screen } from '@/ui/Screen';
import { colors, fonts, radius, spacing } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

export default function PlantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const current = useDatabaseQuery(
    () => getPlant(db, id),
    [plants, tasks, events, infestations],
    [id],
  );
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  // Gardée pendant l'animation de retour, pour ne pas afficher « Plante introuvable ».
  const [deleted, setDeleted] = useState<PlantSummary>();
  const plant = current ?? deleted;
  const history = useDatabaseQuery(() => listHistory(db, id), [events, infestations], [id]);
  const cases = useDatabaseQuery(() => listInfestations(db, id), [infestations], [id]);
  const { speciesOf } = useSpecies();
  const today = useToday();
  const insets = useSafeAreaInsets();
  // Signalement d'un nuisible, en plein écran.
  const [reporting, setReporting] = useState(false);
  const announce = useAnnounceUndo();
  // Un second appui avant la relecture de la base noterait deux arrosages.
  // Libéré dès que la date du dernier arrosage change (arrosage enregistré, ou annulé).
  const watering = useRef(false);
  const lastWateredOn = plant?.lastWateredOn;
  const lastFertilizedOn = plant?.lastFertilizedOn;
  useEffect(() => {
    watering.current = false;
  }, [lastWateredOn, lastFertilizedOn]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/plants'));
  const back = { label: 'Mes plantes', onPress: close };

  if (!plant) {
    return (
      <Screen title="Plante introuvable" back={back}>
        <Text style={styles.detail}>Cette plante a été supprimée.</Text>
      </Screen>
    );
  }

  const roomName = allRooms.find((room) => room.id === plant.roomId)?.name ?? 'Sans pièce';
  const species = speciesOf(plant.speciesId);
  const wateredToday = plant.lastWateredOn === today;

  const water = () => {
    const taskId = plant.wateringTaskId;
    if (!taskId || watering.current) return;
    watering.current = true;
    const action = { type: 'watered' } as const;
    let eventId: string;
    try {
      eventId = recordAction(db, context, taskId, action, toDay(new Date()));
    } catch (error) {
      watering.current = false;
      throw error;
    }
    announce(actionMessage(action, [plant.name]), [eventId]);
  };

  const fertilize = () => {
    if (watering.current) return;
    watering.current = true;
    let feeding: Feeding;
    try {
      feeding = recordFertilizedWatering(db, context, plant.id, toDay(new Date()));
    } catch (error) {
      watering.current = false;
      throw error;
    }
    announce(fertilizedMessage(plant.name, feeding), feeding.eventIds);
  };

  const confirmUndo = (entry: HistoryEntry) => {
    // Un geste double (arrosage avec engrais) s'annule en entier : la confirmation le dit.
    const actions = listGesture(db, entry.id).map(({ type, pest }) => formatAction(type, pest));
    const both = actions.length > 1;
    Alert.alert(
      both ? 'Annuler ces deux actions ?' : 'Annuler cette action ?',
      `${actions.join(' et ')}, ${formatDay(entry.day, today).toLowerCase()}. ${both ? 'Les prochains rappels redeviendront ceux' : 'Le prochain rappel redeviendra celui'} d’avant.`,
      [
        { text: 'Garder', style: 'cancel' },
        { text: 'Annuler l’action', onPress: () => undoGesture(db, context, entry.id) },
      ],
    );
  };

  const confirmDelete = () =>
    Alert.alert(
      `Supprimer ${plant.name} ?`,
      'La plante et tout son historique seront effacés. Cette action est définitive.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            setDeleted(plant);
            deletePhotoFile(deletePlant(db, plant.id));
            close();
          },
        },
      ],
    );

  const reportable = plant.pest === null;
  const pests = <PestSection key={`pest-${plant.id}`} plant={plant} today={today} />;
  const fedToday = wateredToday && plant.lastFertilizedOn === today;

  return (
    <View style={styles.container}>
      <LightStatusBar />
      <View style={[styles.statusBar, { height: insets.top }]} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <PlantPhoto
            path={plant.photoPath}
            style={plant.photoPath ? styles.photo : styles.noPhoto}
          />
          <View style={styles.overPhoto}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={back.label}
              onPress={back.onPress}
              style={styles.round}
            >
              <Icon name="back" size={22} color={colors.header} />
            </Pressable>
            <Link href={{ pathname: '/plants/[id]/edit', params: { id: plant.id } }} asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Modifier"
                style={styles.round}
              >
                <Icon name="pencil" size={22} color={colors.header} />
              </Pressable>
            </Link>
          </View>
        </View>
        <View style={styles.sheet}>
          <View>
            <Text accessibilityRole="header" style={styles.name}>
              {plant.name}
            </Text>
            {species && (
              <Text style={styles.species}>
                {species.name}
                {species.latin !== '' && <Text style={styles.latin}> · {species.latin}</Text>}
              </Text>
            )}
            <Text style={styles.room}>{roomName}</Text>
          </View>
          {/* Des verbes : ces boutons notent ce qu'on fait, ils ne décrivent pas la plante. */}
          <Button
            label={wateredToday ? '✓ Arrosage noté aujourd’hui' : 'Noter un arrosage'}
            icon="drop"
            variant="water"
            disabled={wateredToday}
            prominent
            onPress={water}
          />
          <View style={styles.pair}>
            <View style={styles.half}>
              <Button
                label={fedToday ? '✓ Engrais noté aujourd’hui' : 'Noter avec engrais'}
                accessibilityLabel={fedToday ? undefined : 'Noter un arrosage avec engrais'}
                icon="flask"
                variant="feed"
                size="small"
                paired
                disabled={fedToday}
                onPress={fertilize}
              />
            </View>
            {reportable && (
              <View style={styles.half}>
                <Button
                  label="Signaler un nuisible"
                  icon="bug"
                  variant="pest"
                  size="small"
                  paired
                  onPress={() => setReporting(true)}
                />
              </View>
            )}
          </View>
          {/* Une infestation ouverte passe en tête : c'est là qu'on voit le signalement. */}
          {plant.pest !== null && pests}
          <Card title="Arrosage" kind="water">
            <Text style={cardText.detail}>{formatInterval(plant.intervalDays)}</Text>
            <Text style={cardText.detail}>{formatNextDue(plant.nextDue, today)}</Text>
            <Text style={cardText.detail}>{formatLast('checked', plant.lastCheckedOn, today)}</Text>
            <Text style={cardText.detail}>{formatLast('watered', plant.lastWateredOn, today)}</Text>
          </Card>
          <FertilizerSection key={plant.id} plant={plant} today={today} />
          {plant.pest === null && pests}
          <Card title="Historique">
            <HistoryList
              entries={history}
              infestations={cases}
              today={today}
              onUndo={confirmUndo}
            />
          </Card>
          <Button label="Supprimer la plante" variant="danger" onPress={confirmDelete} />
        </View>
      </ScrollView>
      {reporting && <ReportPestSheet plant={plant} onClose={() => setReporting(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  statusBar: { backgroundColor: colors.header },
  // Format vertical d'un téléphone : une photo horizontale est recadrée.
  photo: { aspectRatio: 3 / 4 },
  // Sans photo, le motif n'a pas besoin de toute cette hauteur.
  noPhoto: { aspectRatio: 4 / 3 },
  overPhoto: {
    position: 'absolute',
    top: spacing.m,
    left: spacing.l,
    right: spacing.l,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  round: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.s,
    backgroundColor: colors.background,
  },
  sheet: {
    marginTop: -spacing.xl,
    padding: spacing.l,
    gap: spacing.m,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
  },
  name: { fontFamily: fonts.bold, fontSize: 24, color: colors.text },
  species: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  latin: { fontFamily: fonts.regular, fontStyle: 'italic', color: colors.muted },
  room: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  pair: { flexDirection: 'row', gap: spacing.s },
  half: { flex: 1 },
  detail: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted },
});
