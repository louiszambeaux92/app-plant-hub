import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { context, db } from '@/db/client';
import { editPlant, getPlant } from '@/db/plant-repository';
import { toDay } from '@/domain/dates';
import { saveWithPhoto } from '@/features/photos/photo-choice';
import { emptyPlantForm, intervalChoiceOf } from '@/features/plants/plant-form';
import { PlantForm } from '@/features/plants/PlantForm';
import { HeaderLayout } from '@/ui/HeaderLayout';
import { Screen } from '@/ui/Screen';

export default function EditPlantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Lu une seule fois : le formulaire garde ensuite sa propre saisie.
  const [plant] = useState(() => getPlant(db, id));
  const close = () => (router.canGoBack() ? router.back() : router.replace('/plants'));
  const back = { label: 'Annuler', onPress: close };

  if (!plant) {
    return (
      <Screen title="Plante introuvable" back={back}>
        <Text>Cette plante a été supprimée.</Text>
      </Screen>
    );
  }

  return (
    <HeaderLayout title="Modifier la plante" back={back}>
      <PlantForm
        initialValues={{
          ...emptyPlantForm,
          name: plant.name,
          roomId: plant.roomId,
          speciesId: plant.speciesId,
          interval: intervalChoiceOf(plant.intervalDays),
        }}
        submitLabel="Enregistrer"
        askLastWatered={false}
        currentPhotoPath={plant.photoPath}
        onSubmit={async (changes, photo) => {
          await saveWithPhoto(photo, context.newId, plant.photoPath, (photoPath) =>
            editPlant(db, context, plant.id, { ...changes, photoPath }, toDay(new Date())),
          );
          close();
        }}
      />
    </HeaderLayout>
  );
}
