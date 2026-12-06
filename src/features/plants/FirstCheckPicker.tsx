import { StyleSheet, View } from 'react-native';

import type { FirstCheck } from '@/domain/care';
import { Chip } from '@/ui/Chip';

interface Props {
  value: FirstCheck;
  onChange: (value: FirstCheck) => void;
}

/** « Vue aujourd'hui » : premier rappel à la fin du rythme ; « À voir aujourd'hui » : tout de suite. */
export function FirstCheckPicker({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      <Chip label="Vue aujourd’hui" selected={value === 'seen'} onPress={() => onChange('seen')} />
      <Chip label="À voir aujourd’hui" selected={value === 'due'} onPress={() => onChange('due')} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
