import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { defaultFertilizerInterval, presetFertilizerIntervals } from '@/domain/fertilizer';
import { fertilizerChoiceOf } from '@/features/fertilizer/fertilizer-form';
import {
  intervalDaysOf,
  maxIntervalDays,
  type IntervalChoice,
} from '@/features/plants/day-choices';
import { IntervalPicker } from '@/features/plants/IntervalPicker';
import { hasTypedText, presetIntervals } from '@/features/plants/plant-form';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { Screen } from '@/ui/Screen';
import { colors } from '@/ui/theme';

import { formatPlantCount } from './messages';

export type Setting =
  { kind: 'watering'; intervalDays: number | null } | { kind: 'fertilizer'; intervalDays: number };

interface Props {
  kind: Setting['kind'];
  count: number;
  onApply: (setting: Setting) => void;
  onCancel: () => void;
}

const texts = {
  watering: {
    title: 'Vérification',
    label: 'Vérifier tous les',
    custom: 'Vérifier tous les combien de jours',
    effect: 'L’échéance repart de la dernière action de chaque plante.',
  },
  fertilizer: {
    title: 'Engrais',
    label: 'Engrais tous les',
    custom: 'Engrais tous les combien de jours',
    effect:
      'Ce réglage remplace celui des plantes déjà suivies et reprend les suivis suspendus. Le dernier apport est conservé.',
  },
};

/** Saisie d'un réglage commun aux plantes choisies, avec un récapitulatif avant d'appliquer. */
export function SelectionSettings({ kind, count, onApply, onCancel }: Props) {
  const [value, setValue] = useState<IntervalChoice>(() =>
    kind === 'watering'
      ? { kind: 'preset', days: presetIntervals[0] }
      : fertilizerChoiceOf(defaultFertilizerInterval),
  );
  const days = intervalDaysOf(value);
  const error =
    days === undefined && hasTypedText(value)
      ? `Indiquez un nombre de jours entre 1 et ${maxIntervalDays}.`
      : undefined;
  const { title, label, custom, effect } = texts[kind];

  const apply = () => {
    if (days === undefined) return;
    if (kind === 'watering') onApply({ kind, intervalDays: days });
    else if (days !== null) onApply({ kind, intervalDays: days });
  };

  return (
    <Modal animationType="slide" onRequestClose={onCancel}>
      {/* Un Modal est hors de l'arbre de l'application : il lui faut ses propres zones sûres. */}
      <SafeAreaProvider>
        <Screen title={title} back={{ label: 'Retour', onPress: onCancel }}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Field label={label} error={error}>
              <IntervalPicker
                value={value}
                onChange={setValue}
                invalid={Boolean(error)}
                presets={kind === 'watering' ? presetIntervals : presetFertilizerIntervals}
                allowNone={kind === 'watering'}
                customLabel={custom}
              />
            </Field>
            <Text style={styles.effect}>{effect}</Text>
            <Button
              label={`Appliquer à ${formatPlantCount(count)}`}
              onPress={apply}
              disabled={days === undefined}
            />
          </ScrollView>
        </Screen>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingBottom: 24 },
  effect: { fontSize: 15, color: colors.muted },
});
