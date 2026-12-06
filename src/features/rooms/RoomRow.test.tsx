import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import type { Room } from '@/db/room-repository';

import { RoomRow, type RoomRowMode } from './RoomRow';

const room = (id: string, name: string): Room => ({ id, name, position: 0, updatedAt: '' });
const salon = room('r1', 'Salon');
const chambre = room('r2', 'Chambre');

function Harness(props: { plantCount: number; onDelete: (moveTo: string | null) => void }) {
  const [mode, setMode] = useState<RoomRowMode>('view');
  return (
    <RoomRow
      room={salon}
      otherRooms={[chambre]}
      plantCount={props.plantCount}
      mode={mode}
      isFirst
      isLast={false}
      onModeChange={setMode}
      onMove={jest.fn()}
      onRename={jest.fn()}
      onDelete={props.onDelete}
    />
  );
}

it('déplace les plantes dans la pièce choisie avant de supprimer', async () => {
  const onDelete = jest.fn();
  await render(<Harness plantCount={3} onDelete={onDelete} />);
  await fireEvent.press(screen.getByLabelText('Supprimer Salon'));
  expect(screen.getByText('Ses 3 plantes iront dans :')).toBeTruthy();
  await fireEvent.press(screen.getByText('Chambre'));
  await fireEvent.press(screen.getByText('Supprimer'));
  expect(onDelete).toHaveBeenCalledWith('r2');
});

it('supprime directement une pièce vide', async () => {
  const onDelete = jest.fn();
  await render(<Harness plantCount={0} onDelete={onDelete} />);
  await fireEvent.press(screen.getByLabelText('Supprimer Salon'));
  expect(screen.queryByText('Sans pièce')).toBeNull();
  await fireEvent.press(screen.getByText('Supprimer'));
  expect(onDelete).toHaveBeenCalledWith(null);
});
