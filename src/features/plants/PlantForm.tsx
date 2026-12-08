import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { db } from '@/db/client';
import type { NewPlant } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { rooms } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { TextField } from '@/ui/TextField';
import { colors } from '@/ui/theme';

import { FirstCheckPicker } from './FirstCheckPicker';
import { IntervalPicker } from './IntervalPicker';
import {
  intervalDaysOf,
  readPlantForm,
  type PlantFormErrors,
  type PlantFormValues,
} from './plant-form';
import { RoomPicker } from './RoomPicker';

interface Props {
  initialValues: PlantFormValues;
  submitLabel: string;
  /** Le choix du premier rappel n'a de sens qu'à l'ajout. */
  askFirstCheck: boolean;
  onSubmit: (plant: NewPlant) => void;
}

/** Formulaire d'ajout ou de modification d'une plante. */
export function PlantForm({ initialValues, submitLabel, askFirstCheck, onSubmit }: Props) {
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<PlantFormErrors>({});
  // Un second appui pendant l'animation de fermeture enregistrerait la plante deux fois.
  const submitted = useRef(false);
  const update = (changes: Partial<PlantFormValues>) => setValues({ ...values, ...changes });

  const intervalDays = intervalDaysOf(values.interval);
  // Une pièce supprimée entre-temps n'est plus proposée.
  const roomId = allRooms.some((room) => room.id === values.roomId) ? values.roomId : null;

  const submit = () => {
    if (submitted.current) return;
    const result = readPlantForm({ ...values, roomId });
    if (result.errors) {
      setErrors(result.errors);
      return;
    }
    submitted.current = true;
    try {
      onSubmit(result.plant);
    } catch (error) {
      // Déverrouillé pour pouvoir réessayer sans perdre la saisie.
      // TODO(itération 5) : afficher l'échec à l'écran ; new.tsx et edit.tsx ne l'attrapent pas encore.
      submitted.current = false;
      throw error;
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.form}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Field label="Nom" error={errors.name}>
        <TextField
          value={values.name}
          onChangeText={(name) => update({ name })}
          placeholder="Monstera du salon"
          accessibilityLabel="Nom"
          autoCapitalize="sentences"
          returnKeyType="done"
          invalid={Boolean(errors.name)}
        />
      </Field>
      <Field label="Pièce">
        <RoomPicker rooms={allRooms} value={roomId} onChange={(id) => update({ roomId: id })} />
      </Field>
      <Field label="Vérifier tous les" error={errors.interval}>
        <IntervalPicker
          value={values.interval}
          onChange={(interval) => update({ interval })}
          invalid={Boolean(errors.interval)}
        />
      </Field>
      {askFirstCheck && intervalDays !== null && (
        <Field label="Premier rappel">
          <FirstCheckPicker
            value={values.firstCheck}
            onChange={(firstCheck) => update({ firstCheck })}
          />
          <Text style={styles.hint}>
            {values.firstCheck === 'due'
              ? 'La plante apparaîtra dès aujourd’hui dans les plantes à voir.'
              : intervalDays === undefined
                ? 'Le premier rappel viendra à la fin du rythme.'
                : `Premier rappel dans ${intervalDays} jour${intervalDays > 1 ? 's' : ''}.`}
          </Text>
        </Field>
      )}
      <Button label={submitLabel} onPress={submit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { gap: 24, paddingBottom: 32 },
  hint: { fontSize: 15, color: colors.muted },
});
