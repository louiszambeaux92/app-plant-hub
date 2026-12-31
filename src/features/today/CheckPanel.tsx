import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Action } from '@/domain/care';
import type { Day } from '@/domain/dates';
import { isFertilizerDue } from '@/domain/fertilizer';
import { formatPest } from '@/domain/pests';
import { fertilizerStateOf } from '@/features/fertilizer/fertilizer-state';
import { PlantPhoto } from '@/features/photos/PlantPhoto';
import { formatInterval, formatLast } from '@/features/plants/format';
import { Button } from '@/ui/Button';
import { colors } from '@/ui/theme';

/** Délais proposés après « Vérifiée, pas arrosée » (maquette « Vérification »). */
export const checkDelays = [1, 3, 7] as const;

/** Reporter renvoie toujours à demain : un seul geste. */
export const postpone: Action = { type: 'postponed', delayDays: 1 };

interface Props {
  plant: PlantSummary;
  roomName: string;
  today: Day;
  /** Bloc « Soin » : une infestation est à traiter. */
  careDue: boolean;
  onCare: (type: 'treated' | 'postponed') => void;
  /** L'arrosage vient d'être noté, il reste le soin : ses boutons disparaissent. */
  wateringNoted: boolean;
  onAction: (action: Action) => void;
  /** « Noter avec engrais », proposé quand l'engrais est prévu. */
  onFertilize: () => void;
  onEdit: () => void;
  onReportPest: () => void;
}

/** Écran de vérification : arrosée, vérifiée avec un délai, ou reportée. */
export function CheckPanel({
  plant,
  roomName,
  today,
  careDue,
  onCare,
  wateringNoted,
  onAction,
  onFertilize,
  onEdit,
  onReportPest,
}: Props) {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <PlantPhoto path={plant.photoPath} style={styles.photo} />
      <View style={styles.details}>
        <Text style={styles.detail}>
          {roomName} · {formatInterval(plant.intervalDays).toLowerCase()}
        </Text>
        <Text style={styles.detail}>{formatLast('watered', plant.lastWateredOn, today)}</Text>
      </View>
      {careDue && plant.pest !== null && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Soin</Text>
          <Text style={styles.detail}>{formatPest(plant.pest)}</Text>
          <Button label="Noter un traitement" onPress={() => onCare('treated')} />
          <Button label="Plus tard" variant="secondary" onPress={() => onCare('postponed')} />
        </View>
      )}
      {!wateringNoted && (
        <>
          <Button label="Noter un arrosage" onPress={() => onAction({ type: 'watered' })} />
          {isFertilizerDue(fertilizerStateOf(plant), today) && (
            <Button
              label="Noter avec engrais"
              accessibilityLabel="Noter un arrosage avec engrais"
              variant="secondary"
              onPress={onFertilize}
            />
          )}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Vérifiée, pas arrosée</Text>
            <Text style={styles.detail}>Revérifier dans :</Text>
            <View style={styles.delays}>
              {checkDelays.map((delayDays) => (
                <View key={delayDays} style={styles.delay}>
                  <Button
                    label={delayDays === 1 ? '1 jour' : `${delayDays} jours`}
                    variant="secondary"
                    onPress={() => onAction({ type: 'checked', delayDays })}
                  />
                </View>
              ))}
            </View>
          </View>
          <Button
            label="Pas le temps, reporter"
            variant="secondary"
            onPress={() => onAction(postpone)}
          />
        </>
      )}
      {/* C'est en arrosant qu'on les repère. Une seule infestation ouverte par plante. */}
      {plant.pest === null && (
        <Button label="Signaler un nuisible" variant="secondary" onPress={onReportPest} />
      )}
      <Button label="Modifier" variant="secondary" onPress={onEdit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20, paddingBottom: 32 },
  photo: { height: 180, borderRadius: 32 },
  details: { gap: 4 },
  detail: { fontSize: 16, color: colors.muted },
  card: { gap: 12, padding: 16, borderWidth: 2, borderColor: colors.border, borderRadius: 24 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  delays: { flexDirection: 'row', gap: 8 },
  delay: { flex: 1 },
});
