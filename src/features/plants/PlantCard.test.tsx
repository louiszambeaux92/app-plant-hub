import { render, screen } from '@testing-library/react-native';

import { PlantCard } from './PlantCard';

const plant = {
  id: 'p1',
  name: 'Monstera',
  roomId: null,
  photoPath: null,
  speciesId: null,
  wateringTaskId: 't1',
  intervalDays: 14,
  nextDue: '2027-01-20',
  lastCheckedOn: null,
  lastWateredOn: null,
  fertilizerIntervalDays: null,
  fertilizerActive: null,
  fertilizerNextDue: null,
  lastFertilizedOn: null,
  pest: null,
  treatmentTaskId: null,
  treatmentIntervalDays: null,
  treatmentNextDue: null,
  lastTreatedOn: null,
};

it('signale ce que la plante attend, et rien quand tout va bien', async () => {
  await render(<PlantCard today="2027-01-10" plant={plant} />);
  expect(screen.getByLabelText('Monstera')).toBeTruthy();
  const hidden = { includeHiddenElements: true };
  expect(screen.queryByTestId(/^icon-/, hidden)).toBeNull();

  await render(
    <PlantCard
      today="2027-01-10"
      plant={{
        ...plant,
        nextDue: '2027-01-10',
        fertilizerIntervalDays: 30,
        fertilizerActive: true,
        pest: 'thrips',
      }}
    />,
  );
  expect(
    screen.getByLabelText('Monstera, à vérifier, engrais prévu, infestée : thrips'),
  ).toBeTruthy();
  for (const icon of ['search', 'flask', 'bug']) {
    expect(screen.getByTestId(`icon-${icon}`, hidden)).toBeTruthy();
  }
});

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
        pest: null,
        treatmentTaskId: null,
        treatmentIntervalDays: null,
        treatmentNextDue: null,
        lastTreatedOn: null,
      }}
    />,
  );
  expect(screen.getByText('Monstera')).toBeTruthy();
  expect(screen.getByText('Vue il y a 4 j')).toBeTruthy();
  expect(screen.getByText('Jamais arrosée')).toBeTruthy();
});
