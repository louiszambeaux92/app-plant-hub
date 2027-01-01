import { StyleSheet, Text, View } from 'react-native';

import type { Room } from '@/db/room-repository';
import { Chip } from '@/ui/Chip';
import { colors, fonts } from '@/ui/theme';

interface Props {
  rooms: Room[];
  value: string | null;
  onChange: (roomId: string | null) => void;
}

/** Choix d'une pièce, ou « Sans pièce ». */
export function RoomPicker({ rooms, value, onChange }: Props) {
  if (rooms.length === 0) {
    return <Text style={styles.hint}>Aucune pièce pour l’instant : créez-les dans Réglages.</Text>;
  }
  return (
    <View style={styles.row}>
      <Chip label="Sans pièce" selected={value === null} onPress={() => onChange(null)} />
      {rooms.map((room) => (
        <Chip
          key={room.id}
          label={room.name}
          selected={value === room.id}
          onPress={() => onChange(room.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
});
