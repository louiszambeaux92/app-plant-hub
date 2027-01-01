import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { recordAction } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { recordFertilizedWatering, type Feeding } from '@/db/fertilizer-repository';
import { getPlant } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { events, infestations, plants, rooms, tasks } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import type { Action } from '@/domain/care';
import { toDay } from '@/domain/dates';
import { ReportPestSheet } from '@/features/pests/ReportPestSheet';
import { formatInterval, formatLast } from '@/features/plants/format';
import { PlantPage, pageText } from '@/features/plants/PlantPage';
import { careDelayDays } from '@/domain/pests';
import { isDue } from '@/domain/today';
import { CheckPanel } from '@/features/today/CheckPanel';
import { actionMessage, careLaterMessage, fertilizedMessage } from '@/features/today/messages';
import { useAnnounceUndo } from '@/features/undo/UndoProvider';
import { Screen } from '@/ui/Screen';
import { colors, fonts } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

export default function CheckScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Relue : la plante peut être modifiée depuis cet écran, puis on revient ici.
  const plant = useDatabaseQuery(
    () => getPlant(db, id),
    [plants, tasks, events, infestations],
    [id],
  );
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const roomName = allRooms.find((room) => room.id === plant?.roomId)?.name ?? 'Sans pièce';
  const today = useToday();
  const announce = useAnnounceUndo();
  // Un second appui pendant l'animation de fermeture noterait l'action deux fois.
  const done = useRef(false);
  const cared = useRef(false);
  // L'écran reste ouvert tant que l'autre volet (arrosage ou soin) attend : le volet noté disparaît.
  const [noted, setNoted] = useState({ watering: false, care: false });
  const [reporting, setReporting] = useState(false);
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
  const careDue = isDue(plant.treatmentNextDue, today) && !noted.care;
  const closeWatering = () => {
    if (careDue) setNoted((current) => ({ ...current, watering: true }));
    else close();
  };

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
    closeWatering();
  };

  const onCare = (type: 'treated' | 'postponed') => {
    if (cared.current || !plant.treatmentTaskId) return;
    cared.current = true;
    const action: Action = type === 'treated' ? { type } : { type, delayDays: careDelayDays };
    let eventId: string;
    try {
      eventId = recordAction(db, context, plant.treatmentTaskId, action, toDay(new Date()));
    } catch (error) {
      cared.current = false;
      throw error;
    }
    const message =
      type === 'treated' ? actionMessage(action, [plant.name]) : careLaterMessage(plant.name);
    announce(message, [eventId]);
    if (!noted.watering && isDue(plant.nextDue, today)) {
      setNoted((current) => ({ ...current, care: true }));
    } else close();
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
    closeWatering();
  };

  return (
    <>
      <PlantPage
        name={plant.name}
        photoPath={plant.photoPath}
        back={back}
        compact
        onEdit={() => router.navigate({ pathname: '/plants/[id]/edit', params: { id: plant.id } })}
        details={
          <>
            <Text style={pageText.detail}>
              {roomName} · {formatInterval(plant.intervalDays).toLowerCase()}
            </Text>
            <Text style={pageText.detail}>{formatLast('watered', plant.lastWateredOn, today)}</Text>
          </>
        }
      >
        <CheckPanel
          plant={plant}
          today={today}
          careDue={careDue}
          onCare={onCare}
          wateringNoted={noted.watering}
          onAction={onAction}
          onFertilize={onFertilize}
          onReportPest={() => setReporting(true)}
        />
      </PlantPage>
      {reporting && <ReportPestSheet plant={plant} onClose={() => setReporting(false)} />}
    </>
  );
}

const styles = StyleSheet.create({
  detail: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted },
});
