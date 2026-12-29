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

import { ROUND_CHECK_DELAY, type CareMark, type Mark } from './round';

interface Props {
  plant: PlantSummary;
  today: Day;
  /** undefined : hors tournée ; null : pas encore notée pendant la tournée. */
  mark?: Mark | null;
  careMark: CareMark | null;
  /** L'arrosage est prévu. */
  water: boolean;
  /** Un soin est prévu. */
  care: boolean;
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
  /** « Traitement fait » et « Plus tard », pendant la tournée. */
  onTreat: () => void;
  onCareLater: () => void;
  /** Pendant la tournée, pour une plante sans infestation en cours. */
  onReportPest: () => void;
}

// Pastilles provisoires, en attendant les icônes validées en SVG.
const badges = { due: '👁', watered: '💧', fertilized: '💧', checked: '✓' } as const;

/** Photo, pastilles, nom et dernières informations d'une carte. */
function CardBody({
  plant,
  lines,
  mark,
  careMark,
  water,
  care,
  feeding,
  selected,
}: {
  plant: PlantSummary;
  lines: string[];
  mark?: Mark | null;
  careMark: CareMark | null;
  water: boolean;
  care: boolean;
  selected?: boolean;
  /** Vrai : la pastille de l'engrais s'affiche. */
  feeding: boolean;
}) {
  return (
    <>
      <PlantPhoto path={plant.photoPath} style={styles.photo}>
        <View style={styles.badges}>
          {water && (
            <View style={[styles.badge, mark && styles.badgeMarked]}>
              <Text style={[styles.badgeText, mark && styles.badgeTextMarked]}>
                {badges[mark?.kind ?? 'due']}
              </Text>
            </View>
          )}
          {feeding && (
            <View style={[styles.badge, styles.feedingBadge]}>
              <Text style={styles.badgeText}>🧪</Text>
            </View>
          )}
          {care && (
            <View style={[styles.badge, careMark && styles.badgeMarked]}>
              <Text style={[styles.badgeText, careMark && styles.badgeTextMarked]}>
                {careMark ? '✓' : '🐞'}
              </Text>
            </View>
          )}
        </View>
        {selected !== undefined && <SelectedMark selected={selected} />}
      </PlantPhoto>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {plant.name}
        </Text>
        {lines.map((line) => (
          <Text
            key={line}
            style={[styles.detail, line.startsWith('✓') && styles.detailMarked]}
            numberOfLines={2}
          >
            {line}
          </Text>
        ))}
      </View>
    </>
  );
}

/** Carte d'une plante à voir. Pendant la tournée, elle montre ce qu'on vient de noter. */
export function DueCard({
  plant,
  today,
  mark,
  careMark,
  water,
  care,
  selected,
  onPress,
  onLongPress,
  onWater,
  onFertilize,
  onSkip,
  onTreat,
  onCareLater,
  onReportPest,
}: Props) {
  const inRound = mark !== undefined;
  // L'engrais accompagne l'arrosage : pas d'arrosage prévu, pas d'engrais proposé.
  const due = water && isFertilizerDue(fertilizerStateOf(plant), today);
  // Après « Avec engrais », l'engrais n'est plus prévu : le bouton reste, pour pouvoir annuler.
  const offerFertilizer = due || mark?.kind === 'fertilized';
  const feeding = offerFertilizer && mark?.kind !== 'checked';
  const spoken = due && !mark ? ', engrais prévu' : '';
  const waterLine =
    mark?.kind === 'fertilized'
      ? '✓ Arrosée avec engrais'
      : mark?.kind === 'watered'
        ? '✓ Arrosée'
        : mark?.kind === 'checked'
          ? `✓ Vérifiée, revoir dans ${ROUND_CHECK_DELAY} j`
          : formatNextDue(plant.nextDue, today);
  const careLine =
    careMark?.kind === 'treated'
      ? '✓ Traitement fait'
      : careMark?.kind === 'postponed'
        ? '✓ Soin à demain'
        : `Soin : ${plant.pest ?? 'réglé'}`;
  const lines = [...(water ? [waterLine] : []), ...(care ? [careLine] : [])];
  const detail = lines.join(', ');
  const done = inRound && (!water || Boolean(mark)) && (!care || Boolean(careMark));
  const selecting = selected !== undefined;

  return (
    <View style={[styles.card, done && styles.marked]}>
      {inRound ? (
        // Pendant la tournée, la photo ne note rien : seuls les deux boutons le font, une plante à la fois.
        <View accessible accessibilityLabel={`${plant.name}, ${detail}${spoken}`}>
          <CardBody
            plant={plant}
            lines={lines}
            mark={mark}
            careMark={careMark}
            water={water}
            care={care}
            feeding={feeding}
          />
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
            lines={lines}
            mark={mark}
            careMark={careMark}
            water={water}
            care={care}
            feeding={feeding}
            selected={selected}
          />
        </Pressable>
      )}
      {inRound && water && (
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
      {inRound && plant.pest === null && (
        <View style={styles.actions}>
          <Chip
            label="🐞 Nuisible ?"
            accessibilityLabel={`${plant.name} : signaler un nuisible`}
            selected={false}
            onPress={onReportPest}
          />
        </View>
      )}
      {inRound && care && (
        <View style={styles.actions}>
          <Text style={styles.careTitle}>Soin</Text>
          <Chip
            label="Traitement fait"
            accessibilityLabel={`${plant.name} : traitement fait`}
            selected={careMark?.kind === 'treated'}
            onPress={onTreat}
          />
          <Chip
            label="Plus tard"
            accessibilityLabel={`${plant.name} : soin plus tard`}
            selected={careMark?.kind === 'postponed'}
            onPress={onCareLater}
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
  badges: { position: 'absolute', top: 8, right: 8, gap: 8 },
  badge: {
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
  feedingBadge: { backgroundColor: colors.soft },
  careTitle: { fontSize: 14, fontWeight: '800', color: colors.text },
  badgeText: { fontSize: 18 },
  badgeTextMarked: { fontWeight: '800', color: colors.onPrimary },
  text: { gap: 2, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10 },
  name: { fontSize: 17, fontWeight: '800', color: colors.text },
  detail: { fontSize: 14, color: colors.muted },
  detailMarked: { fontWeight: '800', color: colors.primary },
  actions: { gap: 8, paddingHorizontal: 14, paddingBottom: 12, alignItems: 'flex-start' },
});
