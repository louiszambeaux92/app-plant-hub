import { render, screen } from '@testing-library/react-native';

import { PlantCard } from './PlantCard';

it('affiche le nom et les dernières dates', async () => {
  await render(
    <PlantCard
      today="2027-01-10"
      plant={{
        id: 'p1',
        name: 'Monstera',
        roomId: null,
        photoPath: null,
        speciesId: null,
        wateringTaskId: 't1',
        intervalDays: 14,
        nextDue: '2027-01-20',
        lastCheckedOn: '2027-01-06',
        lastWateredOn: null,
        fertilizerIntervalDays: null,
        fertilizerActive: null,
        fertilizerNextDue: null,
        lastFertilizedOn: null,
      }}
    />,
  );
  expect(screen.getByText('Monstera')).toBeTruthy();
  expect(screen.getByText('Vue il y a 4 j')).toBeTruthy();
  expect(screen.getByText('Jamais arrosée')).toBeTruthy();
});
