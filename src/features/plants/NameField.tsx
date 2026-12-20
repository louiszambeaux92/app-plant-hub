import { Pressable, StyleSheet, Text, View } from 'react-native';

import { suggestSpecies, type Species } from '@/domain/catalog';
import { normalize } from '@/domain/text';
import { Field } from '@/ui/Field';
import { TextField } from '@/ui/TextField';
import { colors } from '@/ui/theme';

import catalog from '../../../assets/catalog/species.json';

interface Props {
  name: string;
  /** Espèce choisie dans les suggestions, gardée tant que le nom la contient. */
  speciesId: string | null;
  onChange: (name: string, speciesId: string | null) => void;
  error?: string;
}

/** Nom d'une plante, avec des espèces du catalogue proposées pendant la saisie. */
export function NameField({ name, speciesId, onChange, error }: Props) {
  const chosen = catalog.find((species) => species.id === speciesId);
  const suggestions: Species[] = chosen ? [] : suggestSpecies(catalog, name);
  // « Monstera du salon » reste un Monstera ; un nom sans l'espèce l'oublie.
  const type = (text: string) =>
    onChange(text, chosen && normalize(text).includes(normalize(chosen.name)) ? chosen.id : null);
  return (
    <Field label="Nom (obligatoire)" error={error}>
      <TextField
        value={name}
        onChangeText={type}
        placeholder="Monstera du salon"
        accessibilityLabel="Nom"
        autoCapitalize="sentences"
        returnKeyType="done"
        invalid={Boolean(error)}
      />
      {suggestions.length > 0 && (
        <View style={styles.list}>
          {suggestions.map((species) => (
            <Pressable
              key={species.id}
              accessibilityRole="button"
              onPress={() => onChange(species.name, species.id)}
              style={styles.item}
            >
              <Text style={styles.name}>{species.name}</Text>
              <Text style={styles.latin}>{species.latin}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </Field>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: 2, borderColor: colors.soft, borderRadius: 16 },
  item: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 8 },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  latin: { fontSize: 13, fontStyle: 'italic', color: colors.muted },
});
