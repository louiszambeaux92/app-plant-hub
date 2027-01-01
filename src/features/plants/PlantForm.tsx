import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { db } from '@/db/client';
import type { NewPlant } from '@/db/plant-repository';
import { listRooms } from '@/db/room-repository';
import { rooms } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { emptyFertilizerForm } from '@/features/fertilizer/fertilizer-form';
import { FertilizerFields } from '@/features/fertilizer/FertilizerFields';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Chip } from '@/ui/Chip';
import { Field } from '@/ui/Field';
import { TextField } from '@/ui/TextField';
import { colors, fonts, spacing } from '@/ui/theme';

import { unchangedPhoto, type PhotoChoice } from '@/features/photos/photo-choice';
import { PhotoField } from '@/features/photos/PhotoField';
import { IntervalPicker } from './IntervalPicker';
import { LastWateredPicker } from './LastWateredPicker';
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
import { useSpecies } from '@/features/species/use-species';

interface Props {
  initialValues: PlantFormValues;
  submitLabel: string;
  /** Avant le premier champ, et défilant avec le formulaire. */
  header?: ReactNode;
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
  header,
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
  const insets = useSafeAreaInsets();
  const update = (changes: Partial<PlantFormValues>) => setValues({ ...values, ...changes });

  const { speciesOf } = useSpecies();
  // Le nom suit l'espèce tant qu'on n'en a pas saisi un autre.
  const chooseSpecies = (speciesId: string | null, speciesName: string) => {
    const previous = speciesOf(values.speciesId)?.name;
    const followsSpecies = values.name.trim() === '' || values.name === previous;
    // « Aucune espèce » ne donne pas de nom : celui qui est saisi reste.
    update(followsSpecies && speciesName ? { speciesId, name: speciesName } : { speciesId });
  };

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
      // La marge du bas est dans le contenu : sans elle, une bande blanche coupait le formulaire.
      contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + spacing.xl }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {header}
      <Card title="Plante" spaced>
        <Field label="Photo">
          <PhotoField currentPath={currentPhotoPath} value={photo} onChange={setPhoto} />
        </Field>
        <SpeciesField value={values.speciesId} onChange={chooseSpecies} />
        <Field label="Nom (obligatoire)">
          <TextField
            value={values.name}
            onChangeText={(name) => update({ name })}
            placeholder="Monstera du salon"
            accessibilityLabel="Nom"
            autoCapitalize="sentences"
            returnKeyType="done"
          />
        </Field>
        <Field label="Pièce">
          <RoomPicker rooms={allRooms} value={roomId} onChange={(id) => update({ roomId: id })} />
        </Field>
      </Card>
      <Card title="Arrosage" kind="water" spaced>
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
      </Card>
      {askLastWatered && (
        <Card title="Engrais" kind="feed" spaced>
          <View style={styles.chips}>
            <Chip
              label="Suivre l’engrais"
              selected={values.fertilizer !== null}
              onPress={() => update({ fertilizer: values.fertilizer ? null : emptyFertilizerForm })}
            />
          </View>
          {values.fertilizer && (
            <FertilizerFields
              value={values.fertilizer}
              onChange={(fertilizer) => update({ fertilizer })}
              askLastFed
            />
          )}
        </Card>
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
  form: { gap: spacing.m, paddingTop: spacing.l },
  chips: { flexDirection: 'row' },
  hint: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  error: { fontFamily: fonts.semibold, fontSize: 14, color: colors.error },
});
