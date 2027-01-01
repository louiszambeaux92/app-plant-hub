import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { context, db } from '@/db/client';
import {
  countPlantsInRoom,
  createRoom,
  deleteRoom,
  listRooms,
  renameRoom,
  reorderRooms,
} from '@/db/room-repository';
import { plants, rooms } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { RoomRow } from '@/features/rooms/RoomRow';
import { isRoomNameTaken, move, remainingSuggestions } from '@/features/rooms/rooms';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Field } from '@/ui/Field';
import { HeaderLayout } from '@/ui/HeaderLayout';
import { TextField } from '@/ui/TextField';
import { colors, fonts, spacing } from '@/ui/theme';

export default function RoomsScreen() {
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  // Relu quand les plantes changent, pour annoncer combien seront déplacées.
  const counts = useDatabaseQuery(
    () => new Map(listRooms(db).map((room) => [room.id, countPlantsInRoom(db, room.id)])),
    [rooms, plants],
  );
  const [editing, setEditing] = useState<{ id: string; mode: 'rename' | 'delete' } | null>(null);
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState<string>();
  const insets = useSafeAreaInsets();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/settings'));

  // Relu dans la base, pas dans allRooms : deux appuis rapides précèdent le rafraîchissement.
  // La pièce renommée est exclue, pour accepter un simple changement de casse.
  const duplicateError = (name: string, exceptId?: string) => {
    const others = listRooms(db).filter((room) => room.id !== exceptId);
    return isRoomNameTaken(
      name,
      others.map((room) => room.name),
    )
      ? `La pièce « ${name.trim()} » existe déjà.`
      : undefined;
  };

  const add = (name: string) => {
    if (name.trim() === '') return;
    const error = duplicateError(name);
    if (error) {
      setAddError(error);
      return;
    }
    createRoom(db, context, name);
    setNewName('');
    setAddError(undefined);
  };
  const suggestions = remainingSuggestions(allRooms.map((room) => room.name));

  return (
    <HeaderLayout title="Pièces" back={{ label: 'Réglages', onPress: close }}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {allRooms.length === 0 && (
          <Text style={styles.hint}>Où vivent vos plantes ? Ajoutez vos pièces.</Text>
        )}
        {allRooms.map((room, index) => (
          <RoomRow
            key={room.id}
            room={room}
            otherRooms={allRooms.filter((other) => other.id !== room.id)}
            plantCount={counts.get(room.id) ?? 0}
            mode={editing?.id === room.id ? editing.mode : 'view'}
            isFirst={index === 0}
            isLast={index === allRooms.length - 1}
            onModeChange={(mode) => setEditing(mode === 'view' ? null : { id: room.id, mode })}
            onMove={(delta) =>
              reorderRooms(
                db,
                context,
                move(allRooms, index, delta).map((r) => r.id),
              )
            }
            onRename={(name) => {
              const error = duplicateError(name, room.id);
              if (error) return error;
              renameRoom(db, context, room.id, name);
              setEditing(null);
              return undefined;
            }}
            onDelete={(moveTo) => {
              deleteRoom(db, context, room.id, moveTo);
              setEditing(null);
            }}
          />
        ))}
        <Field label="Nouvelle pièce" error={addError}>
          <View style={styles.addRow}>
            <View style={styles.addField}>
              <TextField
                value={newName}
                onChangeText={(name) => {
                  setNewName(name);
                  setAddError(undefined);
                }}
                placeholder="Véranda"
                accessibilityLabel="Nom de la nouvelle pièce"
                returnKeyType="done"
                onSubmitEditing={() => add(newName)}
                invalid={Boolean(addError)}
              />
            </View>
            <Button
              label="Ajouter"
              icon="plus"
              size="small"
              disabled={newName.trim() === ''}
              onPress={() => add(newName)}
            />
          </View>
          {suggestions.length > 0 && (
            <View style={styles.chips}>
              {suggestions.map((name) => (
                <Chip key={name} label={`+ ${name}`} selected={false} onPress={() => add(name)} />
              ))}
            </View>
          )}
        </Field>
      </ScrollView>
    </HeaderLayout>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.m, paddingTop: spacing.l },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  addField: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
});
