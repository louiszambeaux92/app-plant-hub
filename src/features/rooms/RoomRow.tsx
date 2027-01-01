import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Room } from '@/db/room-repository';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Icon, type IconName } from '@/ui/Icon';
import { TextField } from '@/ui/TextField';
import { colors, fonts, radius, spacing } from '@/ui/theme';

export type RoomRowMode = 'view' | 'rename' | 'delete';

interface Props {
  room: Room;
  otherRooms: Room[];
  plantCount: number;
  mode: RoomRowMode;
  isFirst: boolean;
  isLast: boolean;
  onModeChange: (mode: RoomRowMode) => void;
  onMove: (delta: -1 | 1) => void;
  /** Renvoie un message d'erreur si le nom est refusé (doublon, par exemple). */
  onRename: (name: string) => string | undefined;
  onDelete: (moveTo: string | null) => void;
}

/** Une pièce : nom, ordre, renommage et suppression avec déplacement des plantes. */
export function RoomRow(props: Props) {
  const { room, mode, onModeChange } = props;
  return (
    <View style={styles.row}>
      {mode === 'view' && <ViewMode {...props} />}
      {mode === 'rename' && (
        <RenameMode
          initialName={room.name}
          onCancel={() => onModeChange('view')}
          onSave={props.onRename}
        />
      )}
      {mode === 'delete' && <DeleteMode {...props} onCancel={() => onModeChange('view')} />}
    </View>
  );
}

function ViewMode({ room, isFirst, isLast, onMove, onModeChange }: Props) {
  return (
    <View style={styles.view}>
      <Pressable
        style={styles.name}
        onPress={() => onModeChange('rename')}
        accessibilityRole="button"
        accessibilityLabel={`Renommer ${room.name}`}
      >
        <Text style={styles.nameText}>{room.name}</Text>
        {/* Montre qu'un appui sur le nom le modifie. */}
        <Icon name="pencil" size={16} color={colors.muted} />
      </Pressable>
      <IconButton
        icon="up"
        hint={`Monter ${room.name}`}
        disabled={isFirst}
        onPress={() => onMove(-1)}
      />
      <IconButton
        icon="down"
        hint={`Descendre ${room.name}`}
        disabled={isLast}
        onPress={() => onMove(1)}
      />
      <IconButton
        icon="trash"
        danger
        hint={`Supprimer ${room.name}`}
        onPress={() => onModeChange('delete')}
      />
    </View>
  );
}

function IconButton(props: {
  icon: IconName;
  hint: string;
  disabled?: boolean;
  /** En rouge, pour la suppression. */
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.hint}
      disabled={props.disabled}
      onPress={props.onPress}
      hitSlop={6}
      style={[styles.icon, props.danger && styles.dangerIcon, props.disabled && styles.disabled]}
    >
      <Icon name={props.icon} size={18} color={props.danger ? colors.error : colors.primary} />
    </Pressable>
  );
}

function RenameMode(props: {
  initialName: string;
  onCancel: () => void;
  onSave: (name: string) => string | undefined;
}) {
  const [name, setName] = useState(props.initialName);
  const [error, setError] = useState<string>();
  const empty = name.trim() === '';
  const save = () => {
    if (!empty) setError(props.onSave(name));
  };
  return (
    <View style={styles.panel}>
      <TextField
        value={name}
        onChangeText={(text) => {
          setName(text);
          setError(undefined);
        }}
        focusOnShow
        accessibilityLabel="Nom de la pièce"
        returnKeyType="done"
        onSubmitEditing={save}
        invalid={empty || Boolean(error)}
      />
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      <View style={styles.actions}>
        <Button label="Annuler" size="small" variant="soft" onPress={props.onCancel} />
        <Button label="Enregistrer" size="small" disabled={empty} onPress={save} />
      </View>
    </View>
  );
}

function DeleteMode({
  room,
  otherRooms,
  plantCount,
  onDelete,
  onCancel,
}: Props & { onCancel: () => void }) {
  const [moveTo, setMoveTo] = useState<string | null>(null);
  return (
    <View style={styles.panel}>
      <Text style={styles.nameText}>Supprimer {room.name} ?</Text>
      {plantCount > 0 && (
        <>
          <Text style={styles.hint}>
            {plantCount === 1 ? 'Sa plante ira dans :' : `Ses ${plantCount} plantes iront dans :`}
          </Text>
          <View style={styles.chips}>
            <Chip label="Sans pièce" selected={moveTo === null} onPress={() => setMoveTo(null)} />
            {otherRooms.map((other) => (
              <Chip
                key={other.id}
                label={other.name}
                selected={moveTo === other.id}
                onPress={() => setMoveTo(other.id)}
              />
            ))}
          </View>
        </>
      )}
      <View style={styles.actions}>
        <Button label="Annuler" size="small" variant="soft" onPress={onCancel} />
        <Button label="Supprimer" size="small" variant="danger" onPress={() => onDelete(moveTo)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { padding: spacing.m, borderRadius: radius.m, backgroundColor: colors.surface },
  view: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  name: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    paddingLeft: spacing.xs,
  },
  nameText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  icon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
  },
  dangerIcon: { backgroundColor: colors.pestSoft },
  disabled: { opacity: 0.3 },
  panel: { gap: spacing.m },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  error: { fontFamily: fonts.semibold, fontSize: 14, color: colors.error },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.s },
});
