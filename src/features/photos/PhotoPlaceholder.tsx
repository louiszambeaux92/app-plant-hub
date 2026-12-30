import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/ui/theme';

/** Motif d'une plante en pot, le même pour toutes les plantes sans photo. Décoratif. */
export function PhotoPlaceholder() {
  return (
    <Svg
      testID="photo-placeholder"
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
    >
      {/* Trois feuilles, puis le bord et le corps du pot. */}
      <Path d="M50 62C38 50 38 32 50 18c12 14 12 32 0 44z" fill={colors.primary} opacity={0.55} />
      <Path d="M49 63C34 66 23 57 21 42c15-1 27 7 28 21z" fill={colors.primary} opacity={0.4} />
      <Path d="M51 63c15 3 26-6 28-21-15-1-27 7-28 21z" fill={colors.primary} opacity={0.4} />
      <Path d="M33 63h34v7H33z" fill={colors.border} />
      <Path d="M36 70h28l-4 16H40z" fill={colors.border} opacity={0.75} />
    </Svg>
  );
}
