import { addDatabaseChangeListener } from 'expo-sqlite';
import * as Notifications from 'expo-notifications';
import { router, useRootNavigationState } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { db } from '@/db/client';

import { syncReminders } from './sync-reminders';

// Tables dont dépendent les notifications : les plantes à voir et leurs pièces.
const watched = new Set(['plants', 'tasks', 'events', 'rooms', 'infestations']);

// Un appui déjà traité ne se rejoue pas (la dernière réponse reste disponible tant que l'application vit).
let handledResponse: string | null = null;

/**
 * Sans affichage : garde les notifications à jour (ouverture, retour au premier plan, changement
 * des plantes) et ouvre la tournée quand on appuie sur une notification.
 */
export function RemindersBridge() {
  useEffect(() => {
    const sync = () => {
      // Une notification qui ne peut pas être planifiée ne doit pas gêner l'application.
      syncReminders(db).catch(() => undefined);
    };
    sync();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Une action écrit plusieurs lignes : on recalcule une fois, un peu après.
    const changes = addDatabaseChangeListener(({ tableName }) => {
      if (!watched.has(tableName)) return;
      clearTimeout(timer);
      timer = setTimeout(sync, 1000);
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => {
      clearTimeout(timer);
      changes.remove();
      appState.remove();
    };
  }, []);

  const response = Notifications.useLastNotificationResponse();
  // Application fermée : la réponse est connue avant que la navigation soit prête.
  const navigationReady = Boolean(useRootNavigationState()?.key);
  useEffect(() => {
    if (!response || !navigationReady) return;
    const id = `${response.notification.request.identifier}:${response.actionIdentifier}`;
    if (id === handledResponse) return;
    handledResponse = id;
    if (
      response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER &&
      response.notification.request.content.data?.kind === 'round'
    ) {
      router.navigate({ pathname: '/', params: { tournee: '1' } });
    }
  }, [response, navigationReady]);

  return null;
}
