import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { context, db } from '@/db/client';
import { createCustomSpecies } from '@/db/species-repository';
import { searchSpecies, type CustomSpecies } from '@/domain/catalog';
import { normalize } from '@/domain/text';
import { Screen } from '@/ui/Screen';
import { SearchField } from '@/ui/SearchField';
import { colors } from '@/ui/theme';

import catalog from '../../../assets/catalog/species.json';

interface Props {
  visible: boolean;
  custom: readonly CustomSpecies[];
  /** Espèce choisie, ou null pour « Aucune espèce ». */
  onPick: (speciesId: string | null, name: string) => void;
  onClose: () => void;
}

/** Choix d'une espèce : recherche dans le catalogue et dans mes espèces, ou ajout d'une nouvelle. */
export function SpeciesPicker({ visible, custom, onPick, onClose }: Props) {
  const [query, setQuery] = useState('');
  const results = searchSpecies(catalog, custom, query);
  const typed = query.trim();
  const canAdd = normalize(query).length >= 2 && results.length === 0;

  const pick = (speciesId: string | null, name = '') => {
    setQuery('');
    onPick(speciesId, name);
  };
  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      {/* Fond blanc : sans cela, les icônes claires de l'écran en dessous restent. */}
      <StatusBar style="dark" />
      <Screen title="Espèce" back={{ label: 'Annuler', onPress: close }}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Rechercher une espèce" />
        <FlatList
          data={results}
          keyExtractor={(species) => species.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Pressable accessibilityRole="button" onPress={() => pick(null)} style={styles.item}>
              <Text style={styles.none}>Aucune espèce</Text>
            </Pressable>
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => pick(item.id, item.name)}
              style={styles.item}
            >
              <Text style={styles.name}>{item.name}</Text>
              {item.latin !== '' && <Text style={styles.latin}>{item.latin}</Text>}
              {item.custom && <Text style={styles.own}>Mon espèce</Text>}
            </Pressable>
          )}
          ListFooterComponent={
            <View>
              {normalize(query).length < 2 && (
                <Text style={styles.hint}>Tapez au moins deux lettres.</Text>
              )}
              {canAdd && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => pick(createCustomSpecies(db, context, catalog, typed), typed)}
                  style={styles.item}
                >
                  <Text style={styles.add}>Ajouter « {typed} » à mes espèces</Text>
                </Pressable>
              )}
            </View>
          }
        />
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: 24 },
  item: { minHeight: 48, justifyContent: 'center', paddingVertical: 8 },
  none: { fontSize: 16, fontWeight: '800', color: colors.primary },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  latin: { fontSize: 13, fontStyle: 'italic', color: colors.muted },
  own: { fontSize: 13, color: colors.muted },
  add: { fontSize: 16, fontWeight: '800', color: colors.primary },
  hint: { paddingVertical: 8, fontSize: 15, color: colors.muted },
});
