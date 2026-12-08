import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { db } from '@/db/client';
import { deletePlant, getPlant, type PlantSummary } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { events, plants, rooms, tasks } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { formatInterval, formatLast, formatNextDue } from '@/features/plants/format';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

export default function PlantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const current = useDatabaseQuery(() => getPlant(db, id), [plants, tasks, events], [id]);
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  // Gardée pendant l'animation de retour, pour ne pas afficher « Plante introuvable ».
  const [deleted, setDeleted] = useState<PlantSummary>();
  const plant = current ?? deleted;
  const today = useToday();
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
            deletePlant(db, plant.id);
            close();
          },
        },
      ],
    );

  return (
    <Screen title={plant.name} back={back}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.room}>{roomName}</Text>
        <View style={styles.photo} />
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Arrosage</Text>
          <Text style={styles.detail}>{formatInterval(plant.intervalDays)}</Text>
          <Text style={styles.detail}>{formatNextDue(plant.nextDue, today)}</Text>
          <Text style={styles.detail}>{formatLast('checked', plant.lastCheckedOn, today)}</Text>
          <Text style={styles.detail}>{formatLast('watered', plant.lastWateredOn, today)}</Text>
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
  photo: { height: 200, borderRadius: 32, backgroundColor: colors.soft },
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
