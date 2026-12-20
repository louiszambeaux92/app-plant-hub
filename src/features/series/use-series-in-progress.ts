import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { db } from '@/db/client';
import { listRooms } from '@/db/room-repository';

import { readSeries } from './series-store';

/** Ajout de plantes commencé et pas terminé. */
export interface SeriesInProgress {
  /** null : sans pièce. */
  roomName: string | null;
}

/** L'ajout en cours s'il y en a un ; relu à chaque retour sur l'écran. */
export function useSeriesInProgress(): SeriesInProgress | null {
  const [progress, setProgress] = useState<SeriesInProgress | null>(null);
  useFocusEffect(
    useCallback(() => {
      const series = readSeries();
      if (!series) return setProgress(null);
      const room = listRooms(db).find((candidate) => candidate.id === series.roomId);
      return setProgress({ roomName: room?.name ?? null });
    }, []),
  );
  return progress;
}

/** « Continuer l'ajout dans Salon » : dit où l'on en était, sans parler de « série ». */
export function resumeLabel(progress: SeriesInProgress): string {
  return progress.roomName ? `Continuer l’ajout dans ${progress.roomName}` : 'Continuer l’ajout';
}
