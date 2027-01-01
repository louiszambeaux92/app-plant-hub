import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { maxSuggestions, moreSuggestions, suggestSpecies, type Species } from '@/domain/catalog';
import { normalize } from '@/domain/text';
import { Field } from '@/ui/Field';
import { TextField } from '@/ui/TextField';
import { colors, fonts, radius } from '@/ui/theme';

import catalog from '../../../assets/catalog/species.json';

interface Props {
  name: string;
  /**
   * Espèce choisie : les suggestions ne sont plus proposées. Elle est gardée tant que le nom la
   * contient (« Monstera du salon »), et oubliée dès qu'il ne la contient plus.
   */
  speciesId: string | null;
  onChange: (name: string, speciesId: string | null) => void;
  error?: string;
}

/** Nom d'une plante, avec des espèces du catalogue proposées pendant la saisie. */
export function NameField({ name, speciesId, onChange, error }: Props) {
  const chosen = catalog.find((species) => species.id === speciesId);
  const [showAll, setShowAll] = useState(false);
  const matches: Species[] =
    speciesId && chosen ? [] : suggestSpecies(catalog, name, moreSuggestions);
  const suggestions = showAll ? matches : matches.slice(0, maxSuggestions);
  const hidden = matches.length - suggestions.length;
  const type = (text: string) => {
    setShowAll(false);
    const kept = chosen && normalize(text).includes(normalize(chosen.name)) ? chosen.id : null;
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
  // Bordée : le fond de l'ajout en série est blanc.
  list: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
    backgroundColor: colors.background,
  },
  item: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 8 },
  name: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  more: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  latin: { fontFamily: fonts.regular, fontSize: 13, fontStyle: 'italic', color: colors.muted },
});
