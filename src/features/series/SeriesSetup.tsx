import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { context, db } from '@/db/client';
import { createRoom, listRooms } from '@/db/room-repository';
import { rooms } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { isRoomNameTaken, remainingSuggestions } from '@/features/rooms/rooms';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { TextField } from '@/ui/TextField';
import { colors, fonts, radius, spacing } from '@/ui/theme';

import { SeriesExits } from './SeriesExits';

interface Props {
  onStart: (roomId: string | null) => void;
  /** Bilan de la pièce qui vient d'être terminée. */
  summary?: string;
  /** Quitter la série ; proposé seulement après une première pièce. */
  onStop?: () => void;
}

/** Début d'une pièce : laquelle. */
export function SeriesSetup({ onStart, summary, onStop }: Props) {
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const [selected, setSelected] = useState<string | null>(null);
  // Sans aucune pièce, la création est ouverte d'emblée : c'est la seule chose à faire.
  const [creating, setCreating] = useState(() => listRooms(db).length === 0);
  const [newName, setNewName] = useState('');
  const [roomError, setRoomError] = useState<string>();
  const insets = useSafeAreaInsets();

  const addRoom = (name: string) => {
    if (name.trim() === '') return;
    // Relu dans la base : deux appuis rapides précèdent le rafraîchissement.
    const names = listRooms(db).map((room) => room.name);
    if (isRoomNameTaken(name, names)) {
      setRoomError(`La pièce « ${name.trim()} » existe déjà.`);
      return;
    }
    setSelected(createRoom(db, context, name));
    setNewName('');
    setRoomError(undefined);
    setCreating(false);
  };

  const start = () => {
    // Relu dans la base : la pièce qui vient d'être créée n'est peut-être pas encore affichée.
    const exists = listRooms(db).some((room) => room.id === selected);
    onStart(exists ? selected : null);
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {summary && <Text style={styles.summary}>{summary}</Text>}
      <Text style={styles.hint}>Les plantes ajoutées ensuite iront dans cette pièce.</Text>
      <View style={styles.row}>
        <Chip label="Sans pièce" selected={selected === null} onPress={() => setSelected(null)} />
        {allRooms.map((room) => (
          <Chip
            key={room.id}
            label={room.name}
            selected={selected === room.id}
            onPress={() => setSelected(room.id)}
          />
        ))}
        {!creating && (
          <Chip label="+ Nouvelle pièce" selected={false} onPress={() => setCreating(true)} />
        )}
      </View>
      {creating && (
        <View style={styles.create}>
          <View style={styles.row}>
            {remainingSuggestions(allRooms.map((room) => room.name)).map((name) => (
              <Chip key={name} label={`+ ${name}`} selected={false} onPress={() => addRoom(name)} />
            ))}
          </View>
          <View style={styles.addRow}>
            <View style={styles.addField}>
              <TextField
                value={newName}
                onChangeText={(text) => {
                  setNewName(text);
                  setRoomError(undefined);
                }}
                onSubmitEditing={() => addRoom(newName)}
                placeholder="Nom de la pièce"
                accessibilityLabel="Nom de la nouvelle pièce"
                autoCapitalize="sentences"
                returnKeyType="done"
                invalid={Boolean(roomError)}
              />
            </View>
            <Button
              label="Créer"
              variant="soft"
              size="small"
              disabled={newName.trim() === ''}
              onPress={() => addRoom(newName)}
            />
          </View>
          {roomError && (
            <Text accessibilityRole="alert" style={styles.error}>
              {roomError}
            </Text>
          )}
        </View>
      )}
      <Button label="Commencer" icon="play" onPress={start} />
      {onStop && <SeriesExits onStop={onStop} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.l, paddingTop: spacing.l },
  summary: { fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  // Discret : créer une pièce n'est pas l'objet de l'écran.
  create: {
    gap: spacing.m,
    padding: spacing.m,
    borderRadius: radius.m,
    backgroundColor: colors.surface,
  },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  addField: { flex: 1 },
  error: { fontFamily: fonts.semibold, fontSize: 14, color: colors.error },
});
