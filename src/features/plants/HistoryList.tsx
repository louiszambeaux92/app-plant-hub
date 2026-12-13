import { StyleSheet, Text, View } from 'react-native';

import type { HistoryEntry } from '@/db/care-repository';
import type { Day } from '@/domain/dates';
import { Button } from '@/ui/Button';
import { colors } from '@/ui/theme';

import { formatAction, formatDay } from './format';

interface Props {
  /** La plus récente en tête. */
  entries: HistoryEntry[];
  today: Day;
  onUndo: (entry: HistoryEntry) => void;
}

/** Actions d'une plante. Seule la dernière de chaque tâche peut être annulée. */
export function HistoryList({ entries, today, onUndo }: Props) {
  if (entries.length === 0) {
    return <Text style={styles.empty}>Aucune action notée pour l’instant.</Text>;
  }
  const seenTasks = new Set<string>();
  return (
    <View style={styles.list}>
      {entries.map((entry) => {
        const undoable = !seenTasks.has(entry.taskId);
        seenTasks.add(entry.taskId);
        const label = formatAction(entry.type);
        const day = formatDay(entry.day, today);
        return (
          <View key={entry.id} style={styles.row}>
            <View style={styles.text}>
              <Text style={styles.action}>{label}</Text>
              <Text style={styles.day}>{day}</Text>
            </View>
            {undoable && (
              <Button
                label="Annuler"
                accessibilityLabel={`Annuler : ${label}, ${day.toLowerCase()}`}
                size="small"
                variant="secondary"
                onPress={() => onUndo(entry)}
              />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  text: { flex: 1 },
  action: { fontSize: 16, fontWeight: '700', color: colors.text },
  day: { fontSize: 14, color: colors.muted },
  empty: { fontSize: 15, color: colors.muted },
});
