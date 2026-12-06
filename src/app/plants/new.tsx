import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { context, db } from '@/db/client';
import { createPlant } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { rooms } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { toDay } from '@/domain/dates';
import { FirstCheckPicker } from '@/features/plants/FirstCheckPicker';
import { IntervalPicker } from '@/features/plants/IntervalPicker';
import {
  emptyPlantForm,
  intervalDaysOf,
  readPlantForm,
  type PlantFormErrors,
  type PlantFormValues,
} from '@/features/plants/plant-form';
import { RoomPicker } from '@/features/plants/RoomPicker';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { Screen } from '@/ui/Screen';
import { TextField } from '@/ui/TextField';
import { colors } from '@/ui/theme';

export default function NewPlantScreen() {
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const [values, setValues] = useState<PlantFormValues>(emptyPlantForm);
  const [errors, setErrors] = useState<PlantFormErrors>({});
  const update = (changes: Partial<PlantFormValues>) => setValues({ ...values, ...changes });

  const intervalDays = intervalDaysOf(values.interval);
  // Une pièce supprimée entre-temps n'est plus proposée.
  const roomId = allRooms.some((room) => room.id === values.roomId) ? values.roomId : null;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/plants'));

  const save = () => {
    const result = readPlantForm({ ...values, roomId });
    if (result.errors) {
      setErrors(result.errors);
      return;
    }
    createPlant(db, context, result.plant, toDay(new Date()));
    close();
  };

  return (
    <Screen title="Ajouter une plante" back={{ label: 'Mes plantes', onPress: close }}>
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
        {intervalDays !== null && (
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
        <Button label="Ajouter" onPress={save} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 24, paddingBottom: 32 },
  hint: { fontSize: 15, color: colors.muted },
});
