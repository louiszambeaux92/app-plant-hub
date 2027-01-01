import { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { context, db } from '@/db/client';
import { customSpecies, plants, rooms } from '@/db/schema';
import { BackupError } from '@/domain/backup';
import { toDay } from '@/domain/dates';
import { ListItem } from '@/ui/ListItem';
import { colors, fonts, spacing } from '@/ui/theme';
import { useToday } from '@/ui/use-today';

import { exportCollection } from './export-collection';
import { importArchive, pickArchive } from './import-collection';
import { readLastExport } from './last-export';
import { formatLastExport, importWarning, resetWarning } from './messages';
import { resetCollection } from './reset-collection';

function confirm(title: string, message: string, action: string): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
        { text: action, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Export et import de la collection, dans Réglages. */
export function BackupSection() {
  const today = useToday();
  const [lastExport, setLastExport] = useState(readLastExport);
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);
  // Une ref : un second appui peut arriver avant le rendu.
  const running = useRef(false);

  /** Exécute une opération à la fois ; `task` renvoie le message de fin, ou null. */
  const run = async (waiting: string, task: () => Promise<string | null>, failure: string) => {
    if (running.current) return;
    running.current = true;
    setStatus({ text: waiting });
    try {
      // Le zip est calculé d'un bloc : on laisse d'abord le message s'afficher.
      await new Promise((resolve) => setTimeout(resolve, 0));
      const done = await task();
      setStatus(done ? { text: done } : null);
    } catch (error) {
      if (error instanceof BackupError) {
        setStatus({ text: error.message, error: true });
      } else {
        console.warn(error);
        // Message du système, en anglais : utile pour signaler le problème.
        const detail = error instanceof Error ? error.message : String(error);
        setStatus({ text: `${failure}\nDétail technique : ${detail}`, error: true });
      }
    } finally {
      running.current = false;
    }
  };

  const onExport = () =>
    run(
      'Préparation du fichier…',
      async () => {
        await exportCollection(db, context);
        setLastExport(readLastExport());
        return null;
      },
      'L’export a échoué. Vérifiez l’espace libre du téléphone, puis réessayez.',
    );

  const onImport = () =>
    run(
      'Lecture du fichier…',
      async () => {
        const archive = await pickArchive();
        if (!archive) return null;
        const current = db.select().from(plants).all().length;
        const message = importWarning(
          archive.data,
          archive.photos.size,
          current,
          toDay(new Date()),
        );
        if (!(await confirm('Importer ces plantes ?', message, 'Remplacer'))) return null;
        importArchive(db, context, archive);
        return 'Import terminé.';
      },
      'L’import a échoué. Vos plantes n’ont pas changé.',
    );

  const onReset = () =>
    run(
      'Vérification…',
      async () => {
        const message = resetWarning(
          db.select().from(plants).all().length,
          db.select().from(rooms).all().length,
          db.select().from(customSpecies).all().length,
        );
        if (!(await confirm('Tout supprimer ?', message, 'Tout supprimer'))) return null;
        resetCollection(db, context);
        return 'La collection a été réinitialisée.';
      },
      'La réinitialisation a échoué. Vos plantes n’ont pas changé.',
    );

  return (
    <View style={styles.section}>
      <ListItem
        title="Exporter mes plantes"
        icon="upload"
        subtitle={formatLastExport(lastExport, today)}
        onPress={onExport}
      />
      <ListItem
        title="Importer des plantes"
        subtitle="Remplace la collection actuelle"
        icon="download"
        onPress={onImport}
      />
      <ListItem
        title="Réinitialiser la collection"
        subtitle="Supprime toutes les plantes, pièces et photos"
        icon="trash"
        tone="danger"
        onPress={onReset}
      />
      {status && (
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.status, status.error && styles.error]}
        >
          {status.text}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.m },
  status: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  error: { color: colors.error },
});
