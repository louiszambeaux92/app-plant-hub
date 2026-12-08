import { getTableName, type Table } from 'drizzle-orm';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';

/** Paramètres de la lecture : la relancer quand ils changent (un identifiant de route, par exemple). */
type Params = readonly (string | number | boolean | null | undefined)[];

/**
 * Lit la base et relit dès qu'une des tables change, ou quand les paramètres changent.
 * Contrairement à useLiveQuery de Drizzle, qui n'observe que la table principale.
 */
export function useDatabaseQuery<T>(read: () => T, tables: Table[], params: Params = []): T {
  const [data, setData] = useState(read);
  const readRef = useRef(read);
  useEffect(() => {
    readRef.current = read;
  });
  const names = tables.map(getTableName).join(',');
  const key = JSON.stringify(params);

  useEffect(() => {
    const watched = new Set(names.split(','));
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Une transaction signale chaque ligne : on ne relit qu'une fois.
    const scheduleRead = () => {
      if (timer !== undefined) return;
      timer = setTimeout(() => {
        timer = undefined;
        setData(readRef.current());
      }, 0);
    };
    const subscription = addDatabaseChangeListener(({ tableName }) => {
      if (watched.has(tableName)) scheduleRead();
    });
    // Une écriture a pu se glisser entre le rendu et l'abonnement, ou les paramètres ont changé.
    // TODO(si les écrans grossissent) : cette relecture coûte un rendu de plus au montage, et
    // au changement de paramètres le premier rendu montre encore l'ancien résultat.
    scheduleRead();
    return () => {
      subscription.remove();
      clearTimeout(timer);
    };
  }, [names, key]);

  return data;
}
