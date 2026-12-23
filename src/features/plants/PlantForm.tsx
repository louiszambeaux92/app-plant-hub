import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { db } from '@/db/client';
import type { NewPlant } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { rooms } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { emptyFertilizerForm } from '@/features/fertilizer/fertilizer-form';
import { FertilizerFields } from '@/features/fertilizer/FertilizerFields';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Field } from '@/ui/Field';
import { TextField } from '@/ui/TextField';
import { colors } from '@/ui/theme';

import { unchangedPhoto, type PhotoChoice } from '@/features/photos/photo-choice';
import { PhotoField } from '@/features/photos/PhotoField';
import { IntervalPicker } from './IntervalPicker';
import { LastWateredPicker } from './LastWateredPicker';
import { NameField } from './NameField';
import {
  firstReminderHint,
  hasTypedText,
  intervalDaysOf,
  lastWateredDaysAgoOf,
  readPlantForm,
  type PlantFormValues,
} from './plant-form';
import { RoomPicker } from './RoomPicker';
import { SpeciesField } from '@/features/species/SpeciesField';

interface Props {
  initialValues: PlantFormValues;
  submitLabel: string;
  /** Le dernier arrosage ne se demande qu'à l'ajout ; ensuite, il vient de l'historique. */
  askLastWatered: boolean;
  /** Photo déjà enregistrée de la plante modifiée. */
  currentPhotoPath?: string | null;
  /** Peut être asynchrone (la photo est déplacée dans le dossier de l'application). */
  onSubmit: (plant: NewPlant, photo: PhotoChoice) => void | Promise<void>;
}

/** Formulaire d'ajout ou de modification d'une plante. */
export function PlantForm({
  initialValues,
  submitLabel,
  askLastWatered,
  currentPhotoPath = null,
  onSubmit,
}: Props) {
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const [values, setValues] = useState(initialValues);
  const [photo, setPhoto] = useState<PhotoChoice>(unchangedPhoto);
  const [saveError, setSaveError] = useState<string>();
  // Un second appui pendant l'animation de fermeture enregistrerait la plante deux fois.
  const submitted = useRef(false);
  const update = (changes: Partial<PlantFormValues>) => setValues({ ...values, ...changes });

  const intervalDays = intervalDaysOf(values.interval);
  const hint = firstReminderHint(intervalDays, lastWateredDaysAgoOf(values.lastWatered));
  // Une pièce supprimée entre-temps n'est plus proposée.
  const roomId = allRooms.some((room) => room.id === values.roomId) ? values.roomId : null;

  // Le bouton reste désactivé tant qu'il manque le nom ou qu'une durée n'est pas valide.
  const result = readPlantForm({ ...values, roomId });
  const errors = {
    interval: hasTypedText(values.interval) ? result.errors?.interval : undefined,
    lastWatered: hasTypedText(values.lastWatered) ? result.errors?.lastWatered : undefined,
  };

  const submit = async () => {
    if (submitted.current || result.errors) return;
    submitted.current = true;
    setSaveError(undefined);
    try {
      await onSubmit(result.plant, photo);
    } catch {
      // Déverrouillé pour pouvoir réessayer sans perdre la saisie.
      submitted.current = false;
      setSaveError('L’enregistrement a échoué. Réessayez.');
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.form}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Field label="Photo">
        <PhotoField currentPath={currentPhotoPath} value={photo} onChange={setPhoto} />
      </Field>
      {askLastWatered ? (
        <NameField
          name={values.name}
          speciesId={values.speciesId}
          speciesHasOwnField
          onChange={(name, speciesId) => update({ name, speciesId })}
        />
      ) : (
        <Field label="Nom (obligatoire)">
          <TextField
            value={values.name}
            onChangeText={(name) => update({ name })}
            accessibilityLabel="Nom"
            autoCapitalize="sentences"
            returnKeyType="done"
          />
        </Field>
      )}
      <SpeciesField value={values.speciesId} onChange={(speciesId) => update({ speciesId })} />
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
      {askLastWatered && (
        <Field label="Dernier arrosage" error={errors.lastWatered}>
          <LastWateredPicker
            value={values.lastWatered}
            onChange={(lastWatered) => update({ lastWatered })}
            invalid={Boolean(errors.lastWatered)}
          />
          {hint && <Text style={styles.hint}>{hint}</Text>}
        </Field>
      )}
      {askLastWatered && (
        <Field label="Engrais (facultatif)">
          <View style={styles.chips}>
            <Chip
              label="Suivre l’engrais"
              selected={values.fertilizer !== null}
              onPress={() => update({ fertilizer: values.fertilizer ? null : emptyFertilizerForm })}
            />
          </View>
        </Field>
      )}
      {askLastWatered && values.fertilizer && (
        <FertilizerFields
          value={values.fertilizer}
          onChange={(fertilizer) => update({ fertilizer })}
          askLastFed
        />
      )}
      {saveError && (
        <Text accessibilityRole="alert" style={styles.error}>
          {saveError}
        </Text>
      )}
      <Button label={submitLabel} disabled={Boolean(result.errors)} onPress={submit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { gap: 24, paddingBottom: 32 },
  chips: { flexDirection: 'row' },
  hint: { fontSize: 15, color: colors.muted },
  error: { fontSize: 14, fontWeight: '700', color: colors.error },
});
