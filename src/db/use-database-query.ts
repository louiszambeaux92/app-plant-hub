import { getTableName, type Table } from 'drizzle-orm';
import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';

/**
 * Lit la base et relit dès qu'une des tables change.
 * Contrairement à useLiveQuery de Drizzle, qui n'observe que la table principale.
 */
export function useDatabaseQuery<T>(read: () => T, tables: Table[]): T {
  const [data, setData] = useState(read);
  const readRef = useRef(read);
  useEffect(() => {
    readRef.current = read;
  });
  const names = tables.map(getTableName).join(',');

  useEffect(() => {
    const watched = new Set(names.split(','));
    let scheduled = false;
    const subscription = addDatabaseChangeListener(({ tableName }) => {
      if (!watched.has(tableName) || scheduled) return;
      // Une transaction signale chaque ligne : on ne relit qu'une fois.
      scheduled = true;
      setTimeout(() => {
        scheduled = false;
        setData(readRef.current());
      }, 0);
    });
    return () => subscription.remove();
  }, [names]);

  return data;
}
