import { StyleSheet, Text, View } from 'react-native';

import type { HistoryEntry } from '@/db/care-repository';
import type { Infestation } from '@/db/infestation-repository';
import type { Day } from '@/domain/dates';
import { Button } from '@/ui/Button';
import { colors, fonts } from '@/ui/theme';

import { formatAction, formatDay } from './format';

interface Props {
  /** La plus récente en tête. */
  entries: HistoryEntry[];
  /** Leur signalement et leur clôture figurent aussi dans la liste. */
  infestations: Infestation[];
  today: Day;
  onUndo: (entry: HistoryEntry) => void;
}

interface Line {
  key: string;
  label: string;
  day: Day;
  /** Départage les lignes d'un même jour. */
  stamp: string;
  /** Renseignée si l'action peut être annulée. */
  undo?: HistoryEntry;
}

function linesOf(entries: HistoryEntry[], infestations: Infestation[]): Line[] {
  const seenTasks = new Set<string>();
  const lines: Line[] = entries.map((entry) => {
    // Seule la dernière action de chaque tâche s'annule, et aucune d'une infestation clôturée.
    const undoable = !seenTasks.has(entry.taskId) && entry.closedOn === null;
    seenTasks.add(entry.taskId);
    return {
      key: entry.id,
      label: formatAction(entry.type, entry.pest),
      day: entry.day,
      stamp: entry.createdAt,
      undo: undoable ? entry : undefined,
    };
  });
  for (const { id, pest, startedOn, closedOn, updatedAt } of infestations) {
    // Clôturée, l'heure du signalement n'est plus connue : il passe sous les soins du même jour.
    const firstCare = entries
      .filter((entry) => entry.infestationId === id && entry.day === startedOn)
      .at(-1)?.createdAt;
    lines.push({
      key: `open-${id}`,
      label: `Nuisible signalé : ${pest}`,
      day: startedOn,
      stamp: closedOn === null ? updatedAt : (firstCare ?? ''),
    });
    if (closedOn !== null) {
      lines.push({
        key: `closed-${id}`,
        label: `Infestation réglée : ${pest}`,
        day: closedOn,
        stamp: updatedAt,
      });
    }
  }
  const order = (a: string, b: string) => (a === b ? 0 : a < b ? 1 : -1);
  return lines.sort((a, b) => order(a.day, b.day) || order(a.stamp, b.stamp));
}

/** Actions et infestations d'une plante, les plus récentes en tête. */
export function HistoryList({ entries, infestations, today, onUndo }: Props) {
  const lines = linesOf(entries, infestations);
  if (lines.length === 0) {
    return <Text style={styles.empty}>Aucune action notée pour l’instant.</Text>;
  }
  return (
    <View style={styles.list}>
      {lines.map(({ key, label, day, undo }) => {
        const when = formatDay(day, today);
        return (
          <View key={key} style={styles.row}>
            <View style={styles.text}>
              <Text style={styles.action}>{label}</Text>
              <Text style={styles.day}>{when}</Text>
            </View>
            {undo && (
              <Button
                label="Annuler"
                accessibilityLabel={`Annuler : ${label}, ${when.toLowerCase()}`}
                size="small"
                variant="soft"
                onPress={() => onUndo(undo)}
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
  action: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  day: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
});
