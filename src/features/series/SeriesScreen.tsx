import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { context, db } from '@/db/client';
import { createPlant, getPlant, spreadFirstDues } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { toDay } from '@/domain/dates';
import { saveWithPhoto, unchangedPhoto } from '@/features/photos/photo-choice';
import { Button } from '@/ui/Button';
import { HeaderLayout } from '@/ui/HeaderLayout';
import { colors, fonts, spacing } from '@/ui/theme';

import { SeriesCapture, type CapturedPlant } from './SeriesCapture';
import { SeriesExits } from './SeriesExits';
import { SeriesSetup } from './SeriesSetup';
import { clearSeries, readSeries, saveSeries, type Series } from './series-store';

type State =
  /** `done` : bilan de la pièce qui vient d'être terminée. */
  | { step: 'setup'; done?: { count: number; roomName: string | null } }
  | { step: 'capture' | 'resume'; series: Series };

const roomNameOf = (roomId: string | null) =>
  listRooms(db).find((room) => room.id === roomId)?.name ?? null;

/** Les plantes de la série qui existent encore. */
const remaining = (series: Series) => series.plantIds.filter((id) => getPlant(db, id));

const plural = (count: number) => `${count} plante${count > 1 ? 's' : ''}`;
const added = (count: number, roomName: string | null) =>
  `${plural(count)} ajoutée${count > 1 ? 's' : ''} ${roomName ? `dans ${roomName}` : 'sans pièce'}`;

/** Ajout en série, pièce par pièce. Chaque plante est enregistrée tout de suite. */
export function SeriesScreen({ onClose }: { onClose: () => void }) {
  const [state, setState] = useState<State>(() => {
    const series = readSeries();
    return series ? { step: 'resume', series } : { step: 'setup' };
  });
  const finishing = useRef(false);
  const [error, setError] = useState<string>();

  const start = (roomId: string | null) => {
    // Rien n'est enregistré avant la première plante : une pièce vide ne se « reprend » pas.
    const series = { roomId, intervalDays: 14, plantIds: [] };
    finishing.current = false;
    setState({ step: 'capture', series });
  };

  const add = async (series: Series, plant: CapturedPlant) => {
    const { name, speciesId, intervalDays, uri } = plant;
    const photo = uri ? ({ kind: 'picked', uri } as const) : unchangedPhoto;
    const id = await saveWithPhoto(photo, context.newId, null, (photoPath) =>
      createPlant(
        db,
        context,
        {
          name,
          speciesId,
          photoPath,
          // La pièce a pu être supprimée pendant une interruption.
          roomId: roomNameOf(series.roomId) === null ? null : series.roomId,
          intervalDays,
          lastWateredDaysAgo: null,
        },
        toDay(new Date()),
      ),
    );
    const next = { ...series, intervalDays, plantIds: [...series.plantIds, id] };
    try {
      saveSeries(next);
    } catch {
      // La plante existe : une erreur ici ferait réessayer, donc ajouter la plante en double.
      // L'état reste en mémoire ; seule la reprise après une interruption en pâtit.
    }
    setState({ step: 'capture', series: next });
  };

  /** Étale les premiers rappels de la pièce, puis passe à la pièce suivante ou quitte la série. */
  const finish = (series: Series, then: 'next' | 'stop') => {
    if (finishing.current) return;
    finishing.current = true;
    setError(undefined);
    let plantIds: string[];
    try {
      plantIds = remaining(series);
      spreadFirstDues(db, context, plantIds, toDay(new Date()));
      clearSeries();
    } catch {
      // Déverrouillé pour pouvoir réessayer.
      finishing.current = false;
      setError('La pièce n’a pas pu être terminée. Réessayez.');
      return;
    }
    if (then === 'stop') {
      onClose();
      return;
    }
    const done =
      plantIds.length === 0
        ? undefined
        : { count: plantIds.length, roomName: roomNameOf(series.roomId) };
    setState({ step: 'setup', done });
  };

  const title =
    state.step === 'capture'
      ? `${roomNameOf(state.series.roomId) ?? 'Sans pièce'} · plante ${remaining(state.series).length + 1}`
      : state.step === 'setup'
        ? 'Quelle pièce ?'
        : state.step === 'resume'
          ? 'Ajout en cours'
          : 'Plusieurs plantes';

  return (
    <HeaderLayout title={title} back={{ label: 'Mes plantes', onPress: onClose }}>
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      {state.step === 'setup' && (
        <SeriesSetup
          onStart={start}
          summary={state.done && `${added(state.done.count, state.done.roomName)}.`}
          onStop={state.done && onClose}
        />
      )}
      {state.step === 'resume' && (
        <View style={styles.block}>
          <Text style={styles.text}>
            Déjà {added(remaining(state.series).length, roomNameOf(state.series.roomId))}.
          </Text>
          <Button
            label="Continuer cette pièce"
            icon="play"
            onPress={() => {
              finishing.current = false;
              setState({ step: 'capture', series: state.series });
            }}
          />
          <SeriesExits
            onNextRoom={() => finish(state.series, 'next')}
            onStop={() => finish(state.series, 'stop')}
          />
        </View>
      )}
      {state.step === 'capture' && (
        <SeriesCapture
          initialInterval={state.series.intervalDays}
          onAdd={(plant) => add(state.series, plant)}
          onNextRoom={() => finish(state.series, 'next')}
          onStop={() => finish(state.series, 'stop')}
        />
      )}
    </HeaderLayout>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.l, paddingTop: spacing.l },
  text: { fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  error: {
    paddingTop: spacing.m,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.error,
  },
});
