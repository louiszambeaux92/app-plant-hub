import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Day } from '@/domain/dates';
import { isFertilizerDue } from '@/domain/fertilizer';
import { fertilizerStateOf } from '@/features/fertilizer/fertilizer-state';
import { PlantPhoto } from '@/features/photos/PlantPhoto';
import { formatNextDue } from '@/features/plants/format';
import { SelectedMark } from '@/features/selection/SelectedMark';
import { Chip } from '@/ui/Chip';
import { colors } from '@/ui/theme';

import { ROUND_CHECK_DELAY, type Mark } from './round';

interface Props {
  plant: PlantSummary;
  today: Day;
  /** undefined : hors tournée ; null : pas encore notée pendant la tournée. */
  mark?: Mark | null;
  /** Défini pendant une sélection : un appui coche la plante. */
  selected?: boolean;
  onPress: () => void;
  onLongPress: () => void;
  /** « Arrosée », pendant la tournée. */
  onWater: () => void;
  /** « Avec engrais », pendant la tournée. */
  onFertilize: () => void;
  /** « Pas besoin », pendant la tournée. */
  onSkip: () => void;
}

// Pastilles provisoires, en attendant les icônes validées en SVG.
const badges = { due: '👁', watered: '💧', fertilized: '💧', checked: '✓' } as const;

/** Photo, pastille, nom et dernière information d'une carte. */
function CardBody({
  plant,
  detail,
  mark,
  feeding,
  selected,
}: {
  plant: PlantSummary;
  detail: string;
  mark?: Mark | null;
  selected?: boolean;
  /** Vrai : la pastille de l'engrais s'affiche. */
  feeding: boolean;
}) {
  return (
    <>
      <PlantPhoto path={plant.photoPath} style={styles.photo}>
        <View style={[styles.badge, mark && styles.badgeMarked]}>
          <Text style={[styles.badgeText, mark && styles.badgeTextMarked]}>
            {badges[mark?.kind ?? 'due']}
          </Text>
        </View>
        {feeding && (
          <View style={[styles.badge, styles.feedingBadge]}>
            <Text style={styles.badgeText}>🧪</Text>
          </View>
        )}
        {selected !== undefined && <SelectedMark selected={selected} />}
      </PlantPhoto>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {plant.name}
        </Text>
        <Text style={[styles.detail, mark && styles.detailMarked]} numberOfLines={2}>
          {detail}
        </Text>
      </View>
    </>
  );
}

/** Carte d'une plante à voir. Pendant la tournée, elle montre ce qu'on vient de noter. */
export function DueCard({
  plant,
  today,
  mark,
  selected,
  onPress,
  onLongPress,
  onWater,
  onFertilize,
  onSkip,
}: Props) {
  const inRound = mark !== undefined;
  const due = isFertilizerDue(fertilizerStateOf(plant), today);
  // Après « Avec engrais », l'engrais n'est plus prévu : le bouton reste, pour pouvoir annuler.
  const offerFertilizer = due || mark?.kind === 'fertilized';
  const feeding = offerFertilizer && mark?.kind !== 'checked';
  const spoken = due && !mark ? ', engrais prévu' : '';
  const detail =
    mark?.kind === 'fertilized'
      ? '✓ Arrosée avec engrais'
      : mark?.kind === 'watered'
        ? '✓ Arrosée'
        : mark?.kind === 'checked'
          ? `✓ Vérifiée, revoir dans ${ROUND_CHECK_DELAY} j`
          : formatNextDue(plant.nextDue, today);
  const selecting = selected !== undefined;

  return (
    <View style={[styles.card, mark && styles.marked]}>
      {inRound ? (
        // Pendant la tournée, la photo ne note rien : seuls les deux boutons le font, une plante à la fois.
        <View accessible accessibilityLabel={`${plant.name}, ${detail}${spoken}`}>
          <CardBody plant={plant} detail={detail} mark={mark} feeding={feeding} />
        </View>
      ) : (
        <Pressable
          onPress={onPress}
          onLongPress={selecting ? undefined : onLongPress}
          accessibilityRole={selecting ? 'checkbox' : 'button'}
          accessibilityState={selecting ? { checked: selected } : undefined}
          accessibilityLabel={`${plant.name}, ${detail}${spoken}`}
          accessibilityHint={
            selecting ? undefined : 'Ouvre la vérification ; appui long pour sélectionner'
          }
        >
          <CardBody
            plant={plant}
            detail={detail}
            mark={mark}
            feeding={feeding}
            selected={selected}
          />
        </Pressable>
      )}
      {inRound && (
        <View style={styles.actions}>
          <Chip
            label="Arrosée"
            accessibilityLabel={`${plant.name} : arrosée`}
            selected={mark?.kind === 'watered'}
            onPress={onWater}
          />
          {offerFertilizer && (
            <Chip
              label="Avec engrais"
              accessibilityLabel={`${plant.name} : arrosée avec engrais`}
              selected={mark?.kind === 'fertilized'}
              onPress={onFertilize}
            />
          )}
          <Chip
            label="Pas besoin"
            accessibilityLabel={`${plant.name} : pas besoin d’arroser`}
            selected={mark?.kind === 'checked'}
            onPress={onSkip}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: colors.dueBorder,
    borderRadius: 28,
    backgroundColor: colors.background,
  },
  marked: { borderColor: colors.primary, borderWidth: 5 },
  photo: { aspectRatio: 1.2 },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.background,
    borderRadius: 999,
    backgroundColor: colors.dueSoft,
  },
  badgeMarked: { backgroundColor: colors.primary },
  feedingBadge: { top: 56, backgroundColor: colors.soft },
  badgeText: { fontSize: 18 },
  badgeTextMarked: { fontWeight: '800', color: colors.onPrimary },
  text: { gap: 2, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10 },
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  detail: { fontSize: 14, color: colors.muted },
  detailMarked: { fontWeight: '800', color: colors.primary },
  actions: { gap: 8, paddingHorizontal: 14, paddingBottom: 12, alignItems: 'flex-start' },
});
