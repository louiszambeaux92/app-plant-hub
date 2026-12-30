import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { recordAction } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { closeInfestation, setControlInterval } from '@/db/infestation-repository';
import type { PlantSummary } from '@/db/plant-repository';
import { toDay, type Day } from '@/domain/dates';
import { formatPest } from '@/domain/pests';
import { formatDay, formatNextDue } from '@/features/plants/format';
import { intervalDaysOf, type IntervalChoice } from '@/features/plants/day-choices';
import { actionMessage } from '@/features/today/messages';
import { useAnnounceUndo } from '@/features/undo/UndoProvider';
import { Button } from '@/ui/Button';
import { Card, cardText } from '@/ui/Card';
import { spacing } from '@/ui/theme';

import { ControlIntervalField } from './ControlIntervalField';
import { controlChoiceOf } from './pest-form';

/** « de cochenilles », « d’acariens ». */
const of = (pest: string) => (/^[aàâeéèêiîoôuùûh]/i.test(pest) ? `d’${pest}` : `de ${pest}`);

/** Carte « Nuisibles » de la fiche : noter un traitement, clôturer. */
export function PestSection({ plant, today }: { plant: PlantSummary; today: Day }) {
  const [rhythm, setRhythm] = useState<IntervalChoice | null>(null);
  const announce = useAnnounceUndo();
  // Un second appui avant la relecture de la base noterait deux traitements.
  const treating = useRef(false);
  const { pest, lastTreatedOn } = plant;
  useEffect(() => {
    treating.current = false;
  }, [lastTreatedOn]);
  const treatedToday = lastTreatedOn === today;

  const treat = () => {
    if (!plant.treatmentTaskId || treating.current) return;
    treating.current = true;
    const action = { type: 'treated' } as const;
    let eventId: string;
    try {
      eventId = recordAction(db, context, plant.treatmentTaskId, action, toDay(new Date()));
    } catch (error) {
      treating.current = false;
      throw error;
    }
    announce(actionMessage(action, [plant.name]), [eventId]);
  };

  const confirmClose = (name: string) =>
    Alert.alert(`Plus ${of(name)} sur ${plant.name} ?`, 'Le rappel de contrôle s’arrêtera.', [
      { text: 'Pas encore', style: 'cancel' },
      {
        text: 'C’est réglé',
        onPress: () => closeInfestation(db, context, plant.id, toDay(new Date())),
      },
    ]);

  const newDays = rhythm ? intervalDaysOf(rhythm) : undefined;
  const saveRhythm = () => {
    if (newDays == null) return;
    setControlInterval(db, context, plant.id, newDays);
    setRhythm(null);
  };

  return (
    <Card title="Nuisibles" kind="pest">
      {pest === null ? (
        <Text style={cardText.detail}>Aucune infestation en cours</Text>
      ) : (
        <>
          <Text style={cardText.strong}>{formatPest(pest)}</Text>
          <Text style={cardText.detail}>
            Contrôle{' '}
            {plant.treatmentIntervalDays === 1
              ? 'tous les jours'
              : `tous les ${plant.treatmentIntervalDays} jours`}{' '}
            · {formatNextDue(plant.treatmentNextDue, today).toLowerCase()}
          </Text>
          {lastTreatedOn && (
            <Text style={cardText.detail}>
              Dernier traitement : {formatDay(lastTreatedOn, today).toLowerCase()}
            </Text>
          )}
          {rhythm ? (
            <View style={styles.form}>
              <ControlIntervalField value={rhythm} onChange={setRhythm} />
              <Button label="Enregistrer" disabled={newDays == null} onPress={saveRhythm} />
              <Button label="Annuler" variant="soft" onPress={() => setRhythm(null)} />
            </View>
          ) : (
            <View style={styles.actions}>
              <Button
                label={treatedToday ? '✓ Traitement noté aujourd’hui' : 'Noter un traitement'}
                size="small"
                disabled={treatedToday}
                onPress={treat}
              />
              <Button
                label="C’est réglé"
                size="small"
                variant="soft"
                onPress={() => confirmClose(pest)}
              />
              <Button
                label="Modifier le contrôle"
                size="small"
                variant="soft"
                onPress={() => setRhythm(controlChoiceOf(plant.treatmentIntervalDays ?? 7))}
              />
            </View>
          )}
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s, marginTop: spacing.s },
  form: { gap: spacing.l, marginTop: spacing.m },
});
