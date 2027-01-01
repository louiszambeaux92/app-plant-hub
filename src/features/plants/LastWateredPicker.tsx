import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/ui/Chip';
import { TextField } from '@/ui/TextField';
import { colors, fonts } from '@/ui/theme';

import type { LastWateredChoice } from './plant-form';

interface Props {
  value: LastWateredChoice;
  onChange: (choice: LastWateredChoice) => void;
  invalid?: boolean;
  /** Nom du champ des jours, pour le lecteur d'écran. */
  daysLabel?: string;
}

/** Dernier arrosage : aujourd'hui, il y a quelques jours, ou je ne sais pas. */
export function LastWateredPicker({
  value,
  onChange,
  invalid,
  daysLabel = 'Arrosée il y a combien de jours',
}: Props) {
  return (
    <View style={styles.picker}>
      <View style={styles.row}>
        <Chip
          label="Aujourd’hui"
          selected={value.kind === 'today'}
          onPress={() => onChange({ kind: 'today' })}
        />
        <Chip
          label="Il y a…"
          selected={value.kind === 'daysAgo'}
          onPress={() => value.kind !== 'daysAgo' && onChange({ kind: 'daysAgo', text: '' })}
        />
        <Chip
          label="Je ne sais pas"
          selected={value.kind === 'unknown'}
          onPress={() => onChange({ kind: 'unknown' })}
        />
      </View>
      {value.kind === 'daysAgo' && (
        <View style={styles.custom}>
          <Text style={styles.text}>Il y a</Text>
          <View style={styles.days}>
            <TextField
              value={value.text}
              onChangeText={(text) => onChange({ kind: 'daysAgo', text })}
              keyboardType="number-pad"
              maxLength={3}
              // Seulement après l'avoir choisi : pas à l'ouverture d'un formulaire déjà rempli.
              focusOnShow={value.text === ''}
              accessibilityLabel={daysLabel}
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
  text: { fontFamily: fonts.regular, fontSize: 15, color: colors.text },
});
