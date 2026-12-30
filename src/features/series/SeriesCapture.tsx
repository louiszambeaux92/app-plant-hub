import { useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';

import { pickPhoto, type PhotoSource } from '@/features/photos/pick-photo';
import { PlantPhoto } from '@/features/photos/PlantPhoto';
import { IntervalPicker } from '@/features/plants/IntervalPicker';
import { NameField } from '@/features/plants/NameField';
import {
  hasTypedText,
  intervalChoiceOf,
  intervalDaysOf,
  maxIntervalDays,
} from '@/features/plants/plant-form';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { colors } from '@/ui/theme';

import { SeriesExits } from './SeriesExits';

export interface CapturedPlant {
  name: string;
  speciesId: string | null;
  /** Rythme de vérification en jours ; null : aucun rappel. */
  intervalDays: number | null;
  /** Photo temporaire ; undefined : sans photo. */
  uri?: string;
}

interface Props {
  /** Rythme présélectionné ; ensuite, chaque plante reprend celui de la précédente. */
  initialInterval: number | null;
  onAdd: (plant: CapturedPlant) => Promise<void>;
  /** Termine la pièce et passe à la suivante. */
  onNextRoom: () => void;
  /** Termine la pièce et quitte la série. */
  onStop: () => void;
}

/** Une plante de la série : la photo d'abord, le nom ensuite. */
export function SeriesCapture({ initialInterval, onAdd, onNextRoom, onStop }: Props) {
  const [step, setStep] = useState<'photo' | 'name'>('photo');
  const [uri, setUri] = useState<string>();
  const [name, setName] = useState('');
  const [speciesId, setSpeciesId] = useState<string | null>(null);
  const [interval, setInterval] = useState(() => intervalChoiceOf(initialInterval));
  const [message, setMessage] = useState<string>();
  // Des refs : un second appui peut arriver avant le rendu.
  const picking = useRef(false);
  const saving = useRef(false);
  // Revenu à la photo depuis le nom : la plante en cours ne doit pas se perdre.
  const [changing, setChanging] = useState(false);

  // Le bouton retour d'Android revient d'une étape au lieu de quitter l'ajout (et de perdre la
  // plante en cours) : du nom vers la photo, et de la photo « changée » vers le nom.
  useEffect(() => {
    if (step === 'photo' && !changing) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setChanging(step === 'name');
      setStep(step === 'name' ? 'photo' : 'name');
      return true;
    });
    return () => subscription.remove();
  }, [step, changing]);

  const choose = async (source: PhotoSource) => {
    if (picking.current) return;
    picking.current = true;
    setMessage(undefined);
    try {
      const result = await pickPhoto(source);
      if (result.status === 'picked') {
        setUri(result.uri);
        setStep('name');
      } else if (result.status === 'denied') {
        setMessage(
          'L’accès à l’appareil photo est refusé. Autorisez-le dans les réglages du téléphone, ou choisissez dans la galerie.',
        );
      }
    } catch {
      setMessage('La photo n’a pas pu être récupérée. Réessayez.');
    } finally {
      picking.current = false;
    }
  };

  // Le bouton reste désactivé tant qu'il manque le nom ou qu'une durée n'est pas valide.
  const intervalDays = intervalDaysOf(interval);
  const canAdd = name.trim() !== '' && intervalDays !== undefined;
  const intervalError =
    intervalDays === undefined && hasTypedText(interval)
      ? `Indiquez un nombre de jours entre 1 et ${maxIntervalDays}.`
      : undefined;

  const add = async () => {
    if (saving.current || intervalDays === undefined || !canAdd) return;
    saving.current = true;
    setMessage(undefined);
    try {
      await onAdd({ name, speciesId, intervalDays, uri });
      setUri(undefined);
      setName('');
      setSpeciesId(null);
      setChanging(false);
      setStep('photo');
    } catch {
      setMessage('L’enregistrement a échoué. Réessayez.');
    } finally {
      saving.current = false;
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {step === 'photo' ? (
        <>
          <Button label="Prendre une photo" icon="camera" onPress={() => choose('camera')} />
          <View style={styles.pair}>
            <View style={styles.half}>
              <Button
                label="Galerie"
                icon="image"
                variant="secondary"
                onPress={() => choose('library')}
              />
            </View>
            <View style={styles.half}>
              <Button
                label="Sans photo"
                icon="ban"
                variant="secondary"
                onPress={() => {
                  setMessage(undefined);
                  setUri(undefined);
                  setStep('name');
                }}
              />
            </View>
          </View>
          {changing && (
            <Button
              label="Revenir au nom"
              icon="undo"
              variant="secondary"
              onPress={() => setStep('name')}
            />
          )}
        </>
      ) : (
        <>
          <PlantPhoto uri={uri} style={styles.preview}>
            <View style={styles.photoButton}>
              <Button
                label={uri ? 'Changer' : 'Photo'}
                icon="camera"
                accessibilityLabel={uri ? 'Changer la photo' : 'Ajouter une photo'}
                variant="secondary"
                size="small"
                onPress={() => {
                  setChanging(true);
                  setStep('photo');
                }}
              />
            </View>
          </PlantPhoto>
          <NameField
            name={name}
            speciesId={speciesId}
            onChange={(text, species) => {
              setName(text);
              setSpeciesId(species);
            }}
          />
          <Field label="Vérifier tous les" error={intervalError}>
            <IntervalPicker
              value={interval}
              onChange={setInterval}
              invalid={Boolean(intervalError)}
            />
          </Field>
          <Button label="Ajouter la plante" icon="sprout" disabled={!canAdd} onPress={add} />
        </>
      )}
      {message && (
        <Text accessibilityRole="alert" style={styles.message}>
          {message}
        </Text>
      )}
      {step === 'photo' && !changing && <SeriesExits onNextRoom={onNextRoom} onStop={onStop} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingBottom: 32 },
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  preview: { height: 180, borderRadius: 28 },
  // Posé sur la photo : un fond plein, pour rester lisible quelle que soit l'image.
  photoButton: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    borderRadius: 999,
    backgroundColor: colors.background,
  },
  message: { fontSize: 15, color: colors.error },
});
