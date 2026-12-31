import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { context, db } from '@/db/client';
import {
  feedPlants,
  openInfestations,
  setFertilizers,
  setWateringIntervals,
  waterPlants,
} from '@/db/selection-repository';
import { toDay } from '@/domain/dates';
import { useAnnounceUndo } from '@/features/undo/UndoProvider';
import { Button } from '@/ui/Button';
import { colors } from '@/ui/theme';

import { formatSelectionResult } from './messages';
import { SelectionSettings, type Setting } from './SelectionSettings';

interface Props {
  /** Plantes choisies. */
  ids: string[];
  onSelectAll: () => void;
  /** Quitte la sélection, après une action ou sur demande. */
  onDone: () => void;
}

/** Actions sur les plantes choisies, en bas de l'écran. */
export function SelectionBar({ ids, onSelectAll, onDone }: Props) {
  const announce = useAnnounceUndo();
  const [setting, setSetting] = useState<Setting['kind'] | null>(null);

  const water = (record: typeof waterPlants) => {
    const result = record(db, context, ids, toDay(new Date()));
    const message = formatSelectionResult(result);
    if (message) announce(message, result.eventIds);
    else Alert.alert('Rien à noter', 'Tout est déjà noté pour aujourd’hui.');
    onDone();
  };

  const apply = (chosen: Setting) => {
    const today = toDay(new Date());
    if (chosen.kind === 'watering') {
      setWateringIntervals(db, context, ids, chosen.intervalDays, today);
    } else if (chosen.kind === 'fertilizer') {
      setFertilizers(db, context, ids, chosen.intervalDays, today);
    } else {
      openInfestations(db, context, ids, chosen.report, today);
    }
    setSetting(null);
    onDone();
  };

  return (
    <View style={styles.bar}>
      {/* Comme sur la fiche : des verbes, et une action principale. */}
      <Button
        label="Noter un arrosage"
        icon="drop"
        variant="water"
        onPress={() => water(waterPlants)}
      />
      <View style={styles.pair}>
        <View style={styles.half}>
          <Button
            label="Noter avec engrais"
            accessibilityLabel="Noter un arrosage avec engrais"
            icon="flask"
            variant="feed"
            size="small"
            paired
            onPress={() => water(feedPlants)}
          />
        </View>
        <View style={styles.half}>
          <Button
            label="Signaler un nuisible"
            icon="bug"
            variant="pest"
            size="small"
            paired
            onPress={() => setSetting('pest')}
          />
        </View>
      </View>
      <View style={styles.pair}>
        <View style={styles.half}>
          <Button
            label="Régler l’arrosage"
            size="small"
            variant="soft"
            paired
            onPress={() => setSetting('watering')}
          />
        </View>
        <View style={styles.half}>
          <Button
            label="Régler l’engrais"
            size="small"
            variant="soft"
            paired
            onPress={() => setSetting('fertilizer')}
          />
        </View>
      </View>
      <View style={styles.row}>
        <Button label="Tout sélectionner" size="small" variant="secondary" onPress={onSelectAll} />
        <Button label="Fermer" size="small" variant="secondary" onPress={onDone} />
      </View>
      {setting && (
        <SelectionSettings
          kind={setting}
          count={ids.length}
          onApply={apply}
          onCancel={() => setSetting(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Toute la largeur, malgré la marge de la feuille.
  bar: {
    marginHorizontal: -16,
    gap: 8,
    padding: 12,
    borderTopWidth: 2,
    borderTopColor: colors.soft,
    backgroundColor: colors.background,
  },
  pair: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
});
