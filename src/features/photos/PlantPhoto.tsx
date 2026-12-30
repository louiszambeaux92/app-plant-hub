import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/ui/theme';

import { PhotoPlaceholder } from './PhotoPlaceholder';
import { photoUri } from './photo-storage';

interface Props {
  /** Chemin relatif de la photo enregistrée. */
  path?: string | null;
  /** Photo choisie mais pas encore enregistrée ; elle prime sur `path`. */
  uri?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** Photo d'une plante, ou un motif sur fond doux quand il n'y en a pas. Les enfants se posent par-dessus. */
export function PlantPhoto({ path, uri, style, children }: Props) {
  const source = uri ?? (path ? photoUri(path) : undefined);
  return (
    <View style={[styles.frame, style]}>
      {source ? (
        // Décorative : le nom de la plante est lu à côté.
        <Image source={{ uri: source }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <PhotoPlaceholder />
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: colors.soft },
});
