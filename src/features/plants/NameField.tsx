import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { maxSuggestions, moreSuggestions, suggestSpecies, type Species } from '@/domain/catalog';
import { normalize } from '@/domain/text';
import { Field } from '@/ui/Field';
import { TextField } from '@/ui/TextField';
import { colors } from '@/ui/theme';

import catalog from '../../../assets/catalog/species.json';

interface Props {
  name: string;
  /** Espèce choisie : les suggestions ne sont plus proposées. */
  speciesId: string | null;
  /**
   * Vrai quand l'espèce a son propre champ : le nom ne la change jamais. Sinon, elle est gardée
   * tant que le nom la contient (« Monstera du salon »), et oubliée dès qu'il ne la contient plus.
   */
  speciesHasOwnField?: boolean;
  onChange: (name: string, speciesId: string | null) => void;
  error?: string;
}

/** Nom d'une plante, avec des espèces du catalogue proposées pendant la saisie. */
export function NameField({ name, speciesId, speciesHasOwnField, onChange, error }: Props) {
  const chosen = catalog.find((species) => species.id === speciesId);
  const [showAll, setShowAll] = useState(false);
  const matches: Species[] =
    speciesId && (speciesHasOwnField || chosen)
      ? []
      : suggestSpecies(catalog, name, moreSuggestions);
  const suggestions = showAll ? matches : matches.slice(0, maxSuggestions);
  const hidden = matches.length - suggestions.length;
  const type = (text: string) => {
    setShowAll(false);
    const kept = speciesHasOwnField
      ? speciesId
      : chosen && normalize(text).includes(normalize(chosen.name))
        ? chosen.id
        : null;
    onChange(text, kept);
  };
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
          {hidden > 0 && (
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowAll(true)}
              style={styles.item}
            >
              <Text style={styles.more}>Voir plus ({hidden})</Text>
            </Pressable>
          )}
        </View>
      )}
    </Field>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: 2, borderColor: colors.soft, borderRadius: 16 },
  item: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 8 },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  more: { fontSize: 15, fontWeight: '800', color: colors.primary },
  latin: { fontSize: 13, fontStyle: 'italic', color: colors.muted },
});
