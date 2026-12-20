import { router } from 'expo-router';

import { context, db } from '@/db/client';
import { createPlant } from '@/db/plant-repository';
import { toDay } from '@/domain/dates';
import { saveWithPhoto } from '@/features/photos/photo-choice';
import { emptyPlantForm } from '@/features/plants/plant-form';
import { PlantForm } from '@/features/plants/PlantForm';
import { resumeLabel, useSeriesInProgress } from '@/features/series/use-series-in-progress';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';

export default function NewPlantScreen() {
  const inProgress = useSeriesInProgress();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/plants'));

  return (
    <Screen title="Ajouter une plante" back={{ label: 'Mes plantes', onPress: close }}>
      <Button
        label={inProgress ? resumeLabel(inProgress) : 'Plusieurs plantes d’un coup'}
        variant="secondary"
        onPress={() => router.replace('/plants/series')}
      />
      <PlantForm
        initialValues={emptyPlantForm}
        submitLabel="Ajouter"
        askLastWatered
        onSubmit={async (plant, photo) => {
          await saveWithPhoto(photo, context.newId, null, (photoPath) =>
            createPlant(db, context, { ...plant, photoPath }, toDay(new Date())),
          );
          close();
        }}
      />
    </Screen>
  );
}
