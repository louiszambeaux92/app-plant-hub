import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { setFertilizer, setFertilizerActive } from '@/db/fertilizer-repository';
import { context, db } from '@/db/client';
import type { PlantSummary } from '@/db/plant-repository';
import { toDay, type Day } from '@/domain/dates';
import { isFertilizerDue } from '@/domain/fertilizer';
import { formatDay } from '@/features/plants/format';
import { Button } from '@/ui/Button';
import { colors } from '@/ui/theme';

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
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        Engrais
      </Text>
      <Text style={styles.detail}>{tracked ? `Tous les ${interval} jours` : 'Pas de suivi'}</Text>
      {lastFertilizedOn && (
        <Text style={styles.detail}>
          Dernier apport : {formatDay(lastFertilizedOn, today).toLowerCase()}
        </Text>
      )}
      {tracked && <Text style={styles.detail}>{nextFeeding()}</Text>}
      {form ? (
        <View style={styles.form}>
          <FertilizerFields value={form} onChange={setForm} askLastFed={!tracked} />
          <Button label="Enregistrer" disabled={!result?.settings} onPress={save} />
          <Button label="Annuler" variant="secondary" onPress={() => setForm(null)} />
        </View>
      ) : (
        <View style={styles.actions}>
          <Button
            label={tracked ? 'Modifier le rythme' : 'Suivre l’engrais'}
            size="small"
            variant="secondary"
            onPress={open}
          />
          {tracked && (
            <Button
              label={suspended ? 'Reprendre' : 'Suspendre'}
              size="small"
              variant="secondary"
              onPress={() => setFertilizerActive(db, context, plant.id, suspended)}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4, padding: 16, borderWidth: 2, borderColor: colors.soft, borderRadius: 24 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  detail: { fontSize: 15, color: colors.muted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  form: { gap: 16, marginTop: 12 },
});
