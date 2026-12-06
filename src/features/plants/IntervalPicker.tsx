import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/ui/Chip';
import { TextField } from '@/ui/TextField';
import { colors } from '@/ui/theme';

import { presetIntervals, type IntervalChoice } from './plant-form';

interface Props {
  value: IntervalChoice;
  onChange: (choice: IntervalChoice) => void;
  invalid?: boolean;
}

/** Rythme de vérification : 7, 14 ou 21 jours, une autre durée, ou aucun rappel. */
export function IntervalPicker({ value, onChange, invalid }: Props) {
  return (
    <View style={styles.picker}>
      <View style={styles.row}>
        {presetIntervals.map((days) => (
          <Chip
            key={days}
            label={`${days} jours`}
            selected={value.kind === 'preset' && value.days === days}
            onPress={() => onChange({ kind: 'preset', days })}
          />
        ))}
        <Chip
          label="Autre durée"
          selected={value.kind === 'custom'}
          onPress={() => value.kind !== 'custom' && onChange({ kind: 'custom', text: '' })}
        />
        <Chip
          label="Aucun rappel"
          selected={value.kind === 'none'}
          onPress={() => onChange({ kind: 'none' })}
        />
      </View>
      {value.kind === 'custom' && (
        <View style={styles.custom}>
          <Text style={styles.text}>Tous les</Text>
          <View style={styles.days}>
            <TextField
              value={value.text}
              onChangeText={(text) => onChange({ kind: 'custom', text })}
              keyboardType="number-pad"
              maxLength={3}
              autoFocus
              accessibilityLabel="Nombre de jours"
              invalid={invalid}
            />
          </View>
          <Text style={styles.text}>jours</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  custom: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  days: { width: 80 },
  text: { fontSize: 17, color: colors.text },
});
