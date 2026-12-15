import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { maxPhotoSize, photoQuality, photoResize } from '@/domain/photo';

export type PhotoSource = 'camera' | 'library';

export type PickResult =
  { status: 'picked'; uri: string } | { status: 'cancelled' } | { status: 'denied' };

/** Réduit la photo à 1600 px et la compresse ; le résultat est un fichier temporaire. */
async function compress(uri: string, width: number, height: number): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  // Le sélecteur peut ne pas connaître la taille : on la lit sur l'image décodée.
  const size = width > 0 && height > 0 ? { width, height } : await context.renderAsync();
  const resize = photoResize(size.width, size.height, maxPhotoSize);
  if (resize) context.resize(resize);
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: photoQuality });
  return saved.uri;
}

/** Prend une photo ou en choisit une dans la galerie. */
export async function pickPhoto(source: PhotoSource): Promise<PickResult> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { status: 'denied' };
  }
  const options = { mediaTypes: ['images' as const], quality: 1 };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { status: 'cancelled' };
  return { status: 'picked', uri: await compress(asset.uri, asset.width, asset.height) };
}
