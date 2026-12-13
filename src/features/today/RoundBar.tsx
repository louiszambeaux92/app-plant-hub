import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/Button';
import { colors } from '@/ui/theme';

interface Props {
  /** « 2 arrosées, 1 vérifiée, 3 pas vues ». */
  summary: string;
  unseen: number;
  /** Reporte à demain les plantes pas vues, puis ferme la tournée. */
  onPostponeUnseen: () => void;
  /** Ferme la tournée ; les plantes pas vues restent à voir. */
  onClose: () => void;
}

/** Barre de la tournée : avancement et « Terminer », puis le bilan. */
export function RoundBar({ summary, unseen, onPostponeUnseen, onClose }: Props) {
  const [ending, setEnding] = useState(false);

  return (
    <View style={styles.bar}>
      <Text style={styles.summary} accessibilityLiveRegion="polite">
        {ending ? `Bilan : ${summary}` : `Tournée : ${summary}`}
      </Text>
      {!ending ? (
        <View style={styles.actions}>
          <Button label="Terminer" size="small" onPress={() => setEnding(true)} />
        </View>
      ) : unseen > 0 ? (
        <View style={styles.actions}>
          <Button
            label="Continuer"
            size="small"
            variant="secondary"
            onPress={() => setEnding(false)}
          />
          <Button label="Les laisser à voir" size="small" variant="secondary" onPress={onClose} />
          <Button label="Reporter à demain" size="small" onPress={onPostponeUnseen} />
        </View>
      ) : (
        <View style={styles.actions}>
          <Button
            label="Continuer"
            size="small"
            variant="secondary"
            onPress={() => setEnding(false)}
          />
          <Button label="Fermer" size="small" onPress={onClose} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    gap: 10,
    padding: 12,
    borderTopWidth: 2,
    borderTopColor: colors.soft,
    backgroundColor: colors.background,
  },
  summary: { fontSize: 16, fontWeight: '800', color: colors.text },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 },
});
