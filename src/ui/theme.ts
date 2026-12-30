/** Jetons de la direction visuelle (docs/design/direction.md). Les couleurs sont nommées par rôle. */
export const colors = {
  background: '#FFFFFF',
  surface: '#F4F7F5',
  text: '#14261F',
  muted: '#55665E',
  onPrimary: '#FFFFFF',
  primary: '#1B6B4F',
  header: '#17553F',
  // 3:1 au moins sur fond blanc : seuil conseillé pour les bordures de champs.
  border: '#5E8F77',
  soft: '#DFF1E8',
  // Réservé à « Faire la tournée » : les autres couleurs vives désignent un soin.
  accent: '#B8481A',
  error: '#A3271C',
  // Plantes à vérifier (violet) : texte, fond doux, bordure.
  due: '#5B3FA0',
  dueSoft: '#ECE6FA',
  dueBorder: '#7B62BC',
  water: '#14568F',
  waterSoft: '#DCEEFF',
  feed: '#754800',
  feedSoft: '#FFEDB8',
  pest: '#9E2F22',
  pestSoft: '#FFE0DA',
} as const;

export const spacing = { xs: 4, s: 8, m: 12, l: 16, xl: 24 } as const;

export const radius = { s: 12, m: 16, l: 24, pill: 999 } as const;

/**
 * Une famille par graisse : avec une police chargée, Android n'applique pas `fontWeight`.
 * Chargées dans `src/app/_layout.tsx`.
 */
export const fonts = {
  regular: 'Poppins_400Regular',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;
