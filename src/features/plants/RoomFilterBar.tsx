import { ScrollView, StyleSheet } from 'react-native';

import type { RoomFilter } from '@/db/plant-repository';
import type { Room } from '@/db/room-repository';
import { Chip } from '@/ui/Chip';

interface Props {
  rooms: Room[];
  showWithoutRoom: boolean;
  value: RoomFilter;
  onChange: (filter: RoomFilter) => void;
}

/** Pastilles « Toutes », une par pièce, puis « Sans pièce ». */
export function RoomFilterBar({ rooms, showWithoutRoom, value, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bar}
      contentContainerStyle={styles.content}
    >
      <Chip label="Toutes" selected={value === 'all'} onPress={() => onChange('all')} />
      {rooms.map((room) => (
        <Chip
          key={room.id}
          label={room.name}
          selected={typeof value === 'object' && value.roomId === room.id}
          onPress={() => onChange({ roomId: room.id })}
        />
      ))}
      {showWithoutRoom && (
        <Chip label="Sans pièce" selected={value === 'none'} onPress={() => onChange('none')} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Une ScrollView peut rétrécir par défaut : sans flexShrink à 0, la liste des plantes en
  // dessous lui prend de la hauteur quand elle déborde, et coupe les pastilles.
  bar: { flexGrow: 0, flexShrink: 0 },
  content: { gap: 8 },
});
