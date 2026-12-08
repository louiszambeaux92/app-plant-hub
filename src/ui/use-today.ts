import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { msUntilNextDay, toDay, type Day } from '@/domain/dates';

/**
 * Jour local, mis à jour à minuit et au retour de l'application au premier plan.
 * Un toDay(new Date()) calculé au rendu resterait sur la veille si l'application reste ouverte.
 */
export function useToday(): Day {
  const [today, setToday] = useState(() => toDay(new Date()));

  useEffect(() => {
    const refresh = () => setToday(toDay(new Date()));
    let timer: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      timer = setTimeout(() => {
        refresh();
        scheduleMidnight();
      }, msUntilNextDay(new Date()));
    };
    scheduleMidnight();
    // Les minuteries sont suspendues en arrière-plan : on relit au retour.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return today;
}
