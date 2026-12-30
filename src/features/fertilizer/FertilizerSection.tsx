import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { setFertilizer, setFertilizerActive } from '@/db/fertilizer-repository';
import { context, db } from '@/db/client';
import type { PlantSummary } from '@/db/plant-repository';
import { toDay, type Day } from '@/domain/dates';
import { isFertilizerDue } from '@/domain/fertilizer';
import { formatDay } from '@/features/plants/format';
import { Button } from '@/ui/Button';
import { Card, cardText } from '@/ui/Card';
import { spacing } from '@/ui/theme';

import { fertilizerStateOf } from './fertilizer-state';
import {
  emptyFertilizerForm,
  fertilizerChoiceOf,
  readFertilizerForm,
  type FertilizerFormValues,
} from './fertilizer-form';
import { FertilizerFields } from './FertilizerFields';

/** Carte « Engrais » de la fiche : suivre, changer le rythme, suspendre. */
export function FertilizerSection({ plant, today }: { plant: PlantSummary; today: Day }) {
  // null : formulaire fermé.
  const [form, setForm] = useState<FertilizerFormValues | null>(null);
  const { fertilizerIntervalDays: interval, lastFertilizedOn } = plant;
  const tracked = interval !== null;
  const suspended = tracked && plant.fertilizerActive === false;

  const open = () =>
    setForm(
      tracked
        ? { ...emptyFertilizerForm, interval: fertilizerChoiceOf(interval) }
        : emptyFertilizerForm,
    );
  const result = form ? readFertilizerForm(form) : undefined;
  const save = () => {
    if (!result?.settings) return;
    setFertilizer(db, context, plant.id, result.settings, toDay(new Date()));
    setForm(null);
  };

  const nextFeeding = () => {
    if (suspended) return 'Suivi suspendu';
    // L'engrais accompagne l'arrosage : sans rappel d'arrosage, il n'est jamais proposé.
    if (plant.intervalDays === null) return 'Non proposé : pas de rappel d’arrosage';
    if (isFertilizerDue(fertilizerStateOf(plant), today)) return 'Prévu au prochain arrosage';
    return `À partir du ${formatDay(plant.fertilizerNextDue!, today)}`;
  };

  return (
    <Card title="Engrais" kind="feed">
      <Text style={cardText.detail}>{tracked ? `Tous les ${interval} jours` : 'Pas de suivi'}</Text>
      {lastFertilizedOn && (
        <Text style={cardText.detail}>
          Dernier apport : {formatDay(lastFertilizedOn, today).toLowerCase()}
        </Text>
      )}
      {tracked && <Text style={cardText.detail}>{nextFeeding()}</Text>}
      {form ? (
        <View style={styles.form}>
          <FertilizerFields value={form} onChange={setForm} askLastFed={!tracked} />
          <Button label="Enregistrer" disabled={!result?.settings} onPress={save} />
          <Button label="Annuler" variant="soft" onPress={() => setForm(null)} />
        </View>
      ) : (
        <View style={styles.actions}>
          <Button
            label={tracked ? 'Modifier le rythme' : 'Suivre l’engrais'}
            size="small"
            variant="soft"
            onPress={open}
          />
          {tracked && (
            <Button
              label={suspended ? 'Reprendre' : 'Suspendre'}
              size="small"
              variant="soft"
              onPress={() => setFertilizerActive(db, context, plant.id, suspended)}
            />
          )}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s, marginTop: spacing.s },
  form: { gap: spacing.l, marginTop: spacing.m },
});
