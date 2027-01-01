import { StyleSheet, Text, View } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Action } from '@/domain/care';
import type { Day } from '@/domain/dates';
import { isFertilizerDue } from '@/domain/fertilizer';
import { formatPest } from '@/domain/pests';
import { fertilizerStateOf } from '@/features/fertilizer/fertilizer-state';
import { Button } from '@/ui/Button';
import { Card, cardText } from '@/ui/Card';
import { spacing } from '@/ui/theme';

/** Délais proposés après « Vérifiée, pas arrosée » (maquette « Vérification »). */
export const checkDelays = [1, 3, 7] as const;

/** Reporter renvoie toujours à demain : un seul geste. */
export const postpone: Action = { type: 'postponed', delayDays: 1 };

interface Props {
  plant: PlantSummary;
  today: Day;
  /** Bloc « Soin » : une infestation est à traiter. */
  careDue: boolean;
  onCare: (type: 'treated' | 'postponed') => void;
  /** L'arrosage vient d'être noté, il reste le soin : ses boutons disparaissent. */
  wateringNoted: boolean;
  onAction: (action: Action) => void;
  /** « Noter avec engrais », proposé quand l'engrais est prévu. */
  onFertilize: () => void;
  onReportPest: () => void;
}

/** Écran de vérification : arrosée, vérifiée avec un délai, ou reportée. */
export function CheckPanel({
  plant,
  today,
  careDue,
  onCare,
  wateringNoted,
  onAction,
  onFertilize,
  onReportPest,
}: Props) {
  const feeding = isFertilizerDue(fertilizerStateOf(plant), today);
  return (
    <>
      {/* Le soin en tête : c'est lui qu'on oublie une fois la plante arrosée. */}
      {careDue && plant.pest !== null && (
        <Card title="Soin" kind="pest" spaced>
          <Text style={cardText.strong}>{formatPest(plant.pest)}</Text>
          <Button
            label="Noter un traitement"
            icon="bug"
            variant="pest"
            onPress={() => onCare('treated')}
          />
          <Button label="Plus tard" variant="soft" onPress={() => onCare('postponed')} />
        </Card>
      )}
      {!wateringNoted && (
        <Button
          label="Noter un arrosage"
          icon="drop"
          variant="water"
          prominent
          onPress={() => onAction({ type: 'watered' })}
        />
      )}
      {/* C'est en arrosant qu'on repère les nuisibles. Une seule infestation ouverte par plante. */}
      {((!wateringNoted && feeding) || plant.pest === null) && (
        <View style={styles.row}>
          {!wateringNoted && feeding && (
            <View style={styles.half}>
              <Button
                label="Noter avec engrais"
                accessibilityLabel="Noter un arrosage avec engrais"
                icon="flask"
                variant="feed"
                size="small"
                paired
                onPress={onFertilize}
              />
            </View>
          )}
          {plant.pest === null && (
            <View style={styles.half}>
              <Button
                label="Signaler un nuisible"
                icon="bug"
                variant="pest"
                size="small"
                paired
                onPress={onReportPest}
              />
            </View>
          )}
        </View>
      )}
      {!wateringNoted && (
        <>
          <Card title="Vérifiée, pas arrosée" kind="due" spaced>
            <Text style={cardText.detail}>Revérifier dans :</Text>
            <View style={styles.row}>
              {checkDelays.map((delayDays) => (
                <View key={delayDays} style={styles.half}>
                  <Button
                    label={delayDays === 1 ? '1 jour' : `${delayDays} jours`}
                    variant="soft"
                    size="small"
                    paired
                    onPress={() => onAction({ type: 'checked', delayDays })}
                  />
                </View>
              ))}
            </View>
          </Card>
          <Button
            label="Pas le temps, reporter"
            variant="secondary"
            onPress={() => onAction(postpone)}
          />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.s },
  half: { flex: 1 },
});
