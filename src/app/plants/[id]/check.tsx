import { router, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { StyleSheet, Text } from 'react-native';

import { recordAction } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { recordFertilizedWatering, type Feeding } from '@/db/fertilizer-repository';
import { getPlant } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { events, plants, rooms, tasks } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import type { Action } from '@/domain/care';
import { toDay } from '@/domain/dates';
import { CheckPanel } from '@/features/today/CheckPanel';
import { actionMessage, fertilizedMessage } from '@/features/today/messages';
import { useAnnounceUndo } from '@/features/undo/UndoProvider';
import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

export default function CheckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Relue : la plante peut être modifiée depuis cet écran, puis on revient ici.
  const plant = useDatabaseQuery(() => getPlant(db, id), [plants, tasks, events], [id]);
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const roomName = allRooms.find((room) => room.id === plant?.roomId)?.name ?? 'Sans pièce';
  const today = useToday();
  const announce = useAnnounceUndo();
  // Un second appui pendant l'animation de fermeture noterait l'action deux fois.
  const done = useRef(false);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const back = { label: 'Aujourd’hui', onPress: close };

  if (!plant?.wateringTaskId) {
    return (
      <Screen title="Plante introuvable" back={back}>
        <Text style={styles.detail}>Cette plante a été supprimée.</Text>
      </Screen>
    );
  }
  const taskId = plant.wateringTaskId;

  const onAction = (action: Action) => {
    if (done.current) return;
    done.current = true;
    let eventId: string;
    try {
      eventId = recordAction(db, context, taskId, action, toDay(new Date()));
    } catch (error) {
      // Déverrouillé pour pouvoir réessayer, comme PlantForm.
      done.current = false;
      throw error;
    }
    announce(actionMessage(action, [plant.name]), [eventId]);
    close();
  };

  const onFertilize = () => {
    if (done.current) return;
    done.current = true;
    let feeding: Feeding;
    try {
      feeding = recordFertilizedWatering(db, context, plant.id, toDay(new Date()));
    } catch (error) {
      done.current = false;
      throw error;
    }
    announce(fertilizedMessage(plant.name, feeding), feeding.eventIds);
    close();
  };

  return (
    <Screen title={plant.name} back={back}>
      <CheckPanel
        plant={plant}
        roomName={roomName}
        today={today}
        onAction={onAction}
        onFertilize={onFertilize}
        onEdit={() => router.push({ pathname: '/plants/[id]/edit', params: { id: plant.id } })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  detail: { fontSize: 15, color: colors.muted },
});
