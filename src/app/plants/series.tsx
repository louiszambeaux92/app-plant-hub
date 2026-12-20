import { router } from 'expo-router';

import { SeriesScreen } from '@/features/series/SeriesScreen';

export default function PlantSeriesScreen() {
  const close = () => (router.canGoBack() ? router.back() : router.replace('/plants'));
  return <SeriesScreen onClose={close} />;
}
