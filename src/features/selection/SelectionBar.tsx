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
      <View style={styles.row}>
        <Button label="Tout sélectionner" size="small" variant="soft" onPress={onSelectAll} />
        <Button label="Fermer" size="small" variant="secondary" onPress={onDone} />
      </View>
      <View style={styles.row}>
        <Button label="Arrosées" size="small" onPress={() => water(waterPlants)} />
        <Button label="Arrosées avec engrais" size="small" onPress={() => water(feedPlants)} />
        <Button
          label="Vérification"
          size="small"
          variant="secondary"
          onPress={() => setSetting('watering')}
        />
        <Button
          label="Engrais"
          size="small"
          variant="secondary"
          onPress={() => setSetting('fertilizer')}
        />
        <Button
          label="Nuisible"
          size="small"
          variant="secondary"
          onPress={() => setSetting('pest')}
        />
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
  // Toute la largeur, malgré la marge de Screen.
  bar: {
    marginHorizontal: -16,
    gap: 8,
    padding: 12,
    borderTopWidth: 2,
    borderTopColor: colors.soft,
    backgroundColor: colors.background,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
});
