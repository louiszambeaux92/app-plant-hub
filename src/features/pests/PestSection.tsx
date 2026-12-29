import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { recordAction } from '@/db/care-repository';
import { context, db } from '@/db/client';
import { closeInfestation, openInfestation, setControlInterval } from '@/db/infestation-repository';
import type { PlantSummary } from '@/db/plant-repository';
import { toDay, type Day } from '@/domain/dates';
import { formatPest } from '@/domain/pests';
import { formatDay, formatNextDue } from '@/features/plants/format';
import { intervalDaysOf, type IntervalChoice } from '@/features/plants/day-choices';
import { actionMessage } from '@/features/today/messages';
import { useAnnounceUndo } from '@/features/undo/UndoProvider';
import { Button } from '@/ui/Button';
import { colors } from '@/ui/theme';

import { ControlIntervalField } from './ControlIntervalField';
import { controlChoiceOf, emptyPestForm, readPestForm, type PestFormValues } from './pest-form';
import { PestFields } from './PestFields';

/** « de cochenilles », « d’acariens ». */
const of = (pest: string) => (/^[aàâeéèêiîoôuùûh]/i.test(pest) ? `d’${pest}` : `de ${pest}`);

/** Carte « Nuisibles » de la fiche : signaler, noter un traitement, clôturer. */
export function PestSection({ plant, today }: { plant: PlantSummary; today: Day }) {
  // null : formulaire fermé.
  const [form, setForm] = useState<PestFormValues | null>(null);
  const [rhythm, setRhythm] = useState<IntervalChoice | null>(null);
  const announce = useAnnounceUndo();
  // Un second appui avant la relecture de la base noterait deux traitements.
  const treating = useRef(false);
  const { pest, lastTreatedOn } = plant;
  useEffect(() => {
    treating.current = false;
  }, [lastTreatedOn]);
  const treatedToday = lastTreatedOn === today;

  const report = form ? readPestForm(form) : undefined;
  const save = () => {
    if (!report) return;
    openInfestation(db, context, plant.id, report, toDay(new Date()));
    setForm(null);
  };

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
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        Nuisibles
      </Text>
      {pest === null ? (
        <>
          <Text style={styles.detail}>Aucune infestation en cours</Text>
          {form ? (
            <View style={styles.form}>
              <PestFields value={form} onChange={setForm} />
              <Button label="Signaler" disabled={!report} onPress={save} />
              <Button label="Annuler" variant="secondary" onPress={() => setForm(null)} />
            </View>
          ) : (
            <View style={styles.actions}>
              <Button
                label="Signaler un nuisible"
                size="small"
                variant="secondary"
                onPress={() => setForm(emptyPestForm)}
              />
            </View>
          )}
        </>
      ) : (
        <>
          <Text style={styles.pest}>{formatPest(pest)}</Text>
          <Text style={styles.detail}>
            Contrôle{' '}
            {plant.treatmentIntervalDays === 1
              ? 'tous les jours'
              : `tous les ${plant.treatmentIntervalDays} jours`}{' '}
            · {formatNextDue(plant.treatmentNextDue, today).toLowerCase()}
          </Text>
          {lastTreatedOn && (
            <Text style={styles.detail}>
              Dernier traitement : {formatDay(lastTreatedOn, today).toLowerCase()}
            </Text>
          )}
          {rhythm ? (
            <View style={styles.form}>
              <ControlIntervalField value={rhythm} onChange={setRhythm} />
              <Button label="Enregistrer" disabled={newDays == null} onPress={saveRhythm} />
              <Button label="Annuler" variant="secondary" onPress={() => setRhythm(null)} />
            </View>
          ) : (
            <View style={styles.actions}>
              <Button
                label={treatedToday ? '✓ Traitement fait' : 'Traitement fait'}
                size="small"
                disabled={treatedToday}
                onPress={treat}
              />
              <Button
                label="C’est réglé"
                size="small"
                variant="secondary"
                onPress={() => confirmClose(pest)}
              />
              <Button
                label="Modifier le contrôle"
                size="small"
                variant="secondary"
                onPress={() => setRhythm(controlChoiceOf(plant.treatmentIntervalDays ?? 7))}
              />
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4, padding: 16, borderWidth: 2, borderColor: colors.soft, borderRadius: 24 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  pest: { fontSize: 16, fontWeight: '800', color: colors.text },
  detail: { fontSize: 15, color: colors.muted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  form: { gap: 16, marginTop: 12 },
});
