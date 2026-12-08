import { isRoomNameTaken, move, remainingSuggestions } from './rooms';

describe('remainingSuggestions', () => {
  it('écarte les pièces déjà créées, accents et majuscules ignorés', () => {
    expect(remainingSuggestions(['salon', 'SALLE DE BAÍN'])).toEqual([
      'Chambre',
      'Cuisine',
      'Bureau',
    ]);
  });
});

describe('isRoomNameTaken', () => {
  it('reconnaît une pièce existante, accents, majuscules et espaces ignorés', () => {
    expect(isRoomNameTaken('  salon ', ['Salon'])).toBe(true);
    expect(isRoomNameTaken('Salle de bain', ['SALLE DE BAÍN'])).toBe(true);
    expect(isRoomNameTaken('Véranda', ['Salon'])).toBe(false);
  });
});

describe('move', () => {
  const rooms = ['Salon', 'Chambre', 'Bureau'];

  it('monte ou descend un élément', () => {
    expect(move(rooms, 1, -1)).toEqual(['Chambre', 'Salon', 'Bureau']);
    expect(move(rooms, 1, 1)).toEqual(['Salon', 'Bureau', 'Chambre']);
  });

  it('ne sort pas de la liste', () => {
    expect(move(rooms, 0, -1)).toBe(rooms);
    expect(move(rooms, 2, 1)).toBe(rooms);
  });
});
