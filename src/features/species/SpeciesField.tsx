import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Field } from '@/ui/Field';
import { colors } from '@/ui/theme';

import { SpeciesPicker } from './SpeciesPicker';
import { useSpecies } from './use-species';

interface Props {
  value: string | null;
  onChange: (speciesId: string | null) => void;
}

/** Champ « Espèce » d'un formulaire : un appui ouvre le choix. Facultatif. */
export function SpeciesField({ value, onChange }: Props) {
  const { custom, speciesOf } = useSpecies();
  const [open, setOpen] = useState(false);
  const species = speciesOf(value);
  return (
    <Field label="Espèce">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={species ? `Espèce : ${species.name}` : 'Espèce'}
        accessibilityHint="Ouvre le choix de l’espèce"
        onPress={() => setOpen(true)}
        style={styles.button}
      >
        <Text style={species ? styles.value : styles.empty}>
          {species?.name ?? 'Choisir une espèce (facultatif)'}
        </Text>
        {species && species.latin !== '' && <Text style={styles.latin}>{species.latin}</Text>}
      </Pressable>
      <SpeciesPicker
        visible={open}
        custom={custom}
        onPick={(id) => {
          onChange(id);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </Field>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 16,
  },
  value: { fontSize: 16, color: colors.text },
  empty: { fontSize: 16, color: colors.muted },
  latin: { fontSize: 13, fontStyle: 'italic', color: colors.muted },
});
