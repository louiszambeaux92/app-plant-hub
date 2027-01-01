import { StyleSheet, View } from 'react-native';

import { formatPest, presetPests } from '@/domain/pests';
import { Chip } from '@/ui/Chip';
import { Field } from '@/ui/Field';
import { TextField } from '@/ui/TextField';

import { ControlIntervalField } from './ControlIntervalField';
import type { PestFormValues } from './pest-form';

interface Props {
  value: PestFormValues;
  onChange: (value: PestFormValues) => void;
}

/** Nuisible et rythme de contrôle. */
export function PestFields({ value, onChange }: Props) {
  return (
    <>
      <Field label="Nuisible (obligatoire)">
        <View style={styles.pests}>
          {presetPests.map((pest) => (
            <Chip
              key={pest}
              label={formatPest(pest)}
              selected={value.pest === pest}
              onPress={() => onChange({ ...value, pest })}
            />
          ))}
          <Chip
            label="Autre"
            selected={value.pest === 'other'}
            onPress={() => onChange({ ...value, pest: 'other' })}
          />
        </View>
        {value.pest === 'other' && (
          <TextField
            value={value.custom}
            onChangeText={(custom) => onChange({ ...value, custom })}
            maxLength={40}
            focusOnShow
            accessibilityLabel="Nom du nuisible"
          />
        )}
      </Field>
      <ControlIntervalField
        value={value.interval}
        onChange={(interval) => onChange({ ...value, interval })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  pests: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
