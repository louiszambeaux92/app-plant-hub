import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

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
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';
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

  return (
    <Screen title={plant.name} back={back}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {species && (
          <Text style={styles.species}>
            {species.name}
            {species.latin !== '' && <Text style={styles.latin}> · {species.latin}</Text>}
          </Text>
        )}
        <Text style={styles.room}>{roomName}</Text>
        <PlantPhoto path={plant.photoPath} style={styles.photo} />
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Arrosage</Text>
          <Text style={styles.detail}>{formatInterval(plant.intervalDays)}</Text>
          <Text style={styles.detail}>{formatNextDue(plant.nextDue, today)}</Text>
          <Text style={styles.detail}>{formatLast('checked', plant.lastCheckedOn, today)}</Text>
          <Text style={styles.detail}>{formatLast('watered', plant.lastWateredOn, today)}</Text>
        </View>
        <Button
          label={wateredToday ? '✓ Arrosée aujourd’hui' : 'Arrosée aujourd’hui'}
          disabled={wateredToday}
          onPress={water}
        />
        <Button
          label="Arrosée avec engrais"
          variant="secondary"
          disabled={wateredToday && plant.lastFertilizedOn === today}
          onPress={fertilize}
        />
        <FertilizerSection key={plant.id} plant={plant} today={today} />
        <PestSection key={`pest-${plant.id}`} plant={plant} today={today} />
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.cardTitle}>
            Historique
          </Text>
          <HistoryList entries={history} infestations={cases} today={today} onUndo={confirmUndo} />
        </View>
        <Link href={{ pathname: '/plants/[id]/edit', params: { id: plant.id } }} asChild>
          <Button label="Modifier" variant="secondary" />
        </Link>
        <Button label="Supprimer la plante" variant="danger" onPress={confirmDelete} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingBottom: 32 },
  room: { fontSize: 18, fontWeight: '700', color: colors.muted },
  species: { fontSize: 18, fontWeight: '700', color: colors.text },
  latin: { fontStyle: 'italic', fontWeight: '400', color: colors.muted },
  photo: { height: 200, borderRadius: 32 },
  card: {
    gap: 4,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.soft,
    borderRadius: 24,
  },
  cardTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  detail: { fontSize: 15, color: colors.muted },
});
