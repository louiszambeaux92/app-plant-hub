import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/Button';
import { colors, fonts, radius } from '@/ui/theme';

import type { PhotoChoice } from './photo-choice';
import { pickPhoto, type PhotoSource } from './pick-photo';
import { PlantPhoto } from './PlantPhoto';

interface Props {
  /** Photo déjà enregistrée, affichée tant qu'on ne la change pas. */
  currentPath: string | null;
  value: PhotoChoice;
  onChange: (choice: PhotoChoice) => void;
}

/** Choix de la photo : appareil, galerie ou retrait. */
export function PhotoField({ currentPath, value, onChange }: Props) {
  const [message, setMessage] = useState<string>();
  const [busy, setBusy] = useState(false);

  const shown = value.kind === 'picked' ? undefined : value.kind === 'removed' ? null : currentPath;
  const hasPhoto = value.kind === 'picked' || Boolean(shown);

  const choose = async (source: PhotoSource) => {
    if (busy) return;
    setBusy(true);
    setMessage(undefined);
    try {
      const result = await pickPhoto(source);
      if (result.status === 'picked') onChange({ kind: 'picked', uri: result.uri });
      else if (result.status === 'denied') {
        setMessage(
          'L’accès à l’appareil photo est refusé. Autorisez-le dans les réglages du téléphone, ou choisissez dans la galerie.',
        );
      }
    } catch {
      setMessage('La photo n’a pas pu être récupérée. Réessayez.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.field}>
      <PlantPhoto
        path={shown}
        uri={value.kind === 'picked' ? value.uri : undefined}
        style={styles.preview}
      />
      <View style={styles.actions}>
        <Button
          label={hasPhoto ? 'Reprendre' : 'Prendre une photo'}
          icon="camera"
          variant="soft"
          size="small"
          disabled={busy}
          onPress={() => choose('camera')}
        />
        <Button
          label="Ouvrir la galerie"
          icon="image"
          variant="soft"
          size="small"
          disabled={busy}
          onPress={() => choose('library')}
        />
        {hasPhoto && (
          <Button
            label="Retirer"
            variant="danger"
            size="small"
            onPress={() => {
              setMessage(undefined);
              onChange({ kind: 'removed' });
            }}
          />
        )}
      </View>
      {message && (
        <Text accessibilityRole="alert" style={styles.message}>
          {message}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 12 },
  preview: { height: 180, borderRadius: radius.m },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  message: { fontFamily: fonts.regular, fontSize: 14, color: colors.error },
});
