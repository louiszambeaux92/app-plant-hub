import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PlantSummary } from '@/db/plant-repository';
import type { Day } from '@/domain/dates';
import { isFertilizerDue } from '@/domain/fertilizer';
import { fertilizerStateOf } from '@/features/fertilizer/fertilizer-state';
import { PlantPhoto } from '@/features/photos/PlantPhoto';
import { formatNextDue } from '@/features/plants/format';
import { SelectedMark } from '@/features/selection/SelectedMark';
import { CareBadge } from '@/ui/CareBadge';
import { Chip } from '@/ui/Chip';
import { colors, fonts, radius, spacing } from '@/ui/theme';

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
  /** « Arroser », pendant la tournée. */
  onWater: () => void;
  /** « Avec engrais », pendant la tournée. */
  onFertilize: () => void;
  /** « Pas besoin », pendant la tournée. */
  onSkip: () => void;
  /** « Traiter » et « Plus tard », pendant la tournée. */
  onTreat: () => void;
  onCareLater: () => void;
  /** Pendant la tournée, pour une plante sans infestation en cours. */
  onReportPest: () => void;
}

// Ce qui vient d'être noté pendant la tournée.
const marks = { watered: 'drop', fertilized: 'drop', checked: 'check' } as const;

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
          {water &&
            (mark ? <CareBadge kind="done" icon={marks[mark.kind]} /> : <CareBadge kind="due" />)}
          {feeding && <CareBadge kind="feed" />}
          {care && <CareBadge kind={careMark ? 'done' : 'pest'} />}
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
  // Après « Avec engrais », l'engrais n'est plus prévu : la pastille de la carte reste.
  const feeding = (due || mark?.kind === 'fertilized') && mark?.kind !== 'checked';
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
          // Toujours défini : sinon, relâcher l'appui long compte comme un appui et décoche.
          onLongPress={onLongPress}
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
      {/* Des verbes tant que rien n'est noté ; coché, le libellé dit ce qui a été fait. */}
      {inRound && water && (
        <View style={styles.actions}>
          <Chip
            label={mark?.kind === 'watered' ? 'Arrosée' : 'Arroser'}
            accessibilityLabel={`${plant.name} : ${mark?.kind === 'watered' ? 'arrosée' : 'arroser'}`}
            icon={mark?.kind === 'watered' ? 'check' : 'drop'}
            tone="water"
            selected={mark?.kind === 'watered'}
            onPress={onWater}
          />
          {/* Proposé même quand l’engrais n’est pas prévu : on a pu en mettre quand même. */}
          <Chip
            label="Avec engrais"
            accessibilityLabel={`${plant.name} : ${mark?.kind === 'fertilized' ? 'arrosée' : 'arroser'} avec engrais`}
            icon={mark?.kind === 'fertilized' ? 'check' : 'flask'}
            tone="feed"
            selected={mark?.kind === 'fertilized'}
            onPress={onFertilize}
          />
          <Chip
            label="Pas besoin"
            accessibilityLabel={`${plant.name} : pas besoin d’arroser`}
            icon={mark?.kind === 'checked' ? 'check' : 'ban'}
            selected={mark?.kind === 'checked'}
            onPress={onSkip}
          />
        </View>
      )}
      {inRound && care && (
        <View style={styles.actions}>
          <Text style={styles.careTitle}>Soin</Text>
          <Chip
            label={careMark?.kind === 'treated' ? 'Traitée' : 'Traiter'}
            accessibilityLabel={`${plant.name} : ${careMark?.kind === 'treated' ? 'traitée' : 'traiter'}`}
            icon={careMark?.kind === 'treated' ? 'check' : 'bug'}
            tone="pest"
            selected={careMark?.kind === 'treated'}
            onPress={onTreat}
          />
          <Chip
            label="Plus tard"
            icon={careMark?.kind === 'postponed' ? 'check' : undefined}
            accessibilityLabel={`${plant.name} : soin plus tard`}
            selected={careMark?.kind === 'postponed'}
            onPress={onCareLater}
          />
        </View>
      )}
      {inRound && plant.pest === null && (
        <View style={styles.actions}>
          <Chip
            label="Nuisible ?"
            accessibilityLabel={`${plant.name} : signaler un nuisible`}
            icon="bug"
            tone="pest"
            selected={false}
            onPress={onReportPest}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // La bordure transparente garde la même taille quand la carte est notée.
  card: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: colors.surface,
    borderRadius: radius.l,
    backgroundColor: colors.surface,
  },
  marked: { borderColor: colors.primary },
  photo: { aspectRatio: 1.2 },
  badges: { position: 'absolute', top: 8, right: 8, gap: 8 },
  careTitle: {
    paddingHorizontal: spacing.xs,
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.text,
  },
  text: { gap: 2, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10 },
  name: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  detail: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  detailMarked: { fontFamily: fonts.semibold, color: colors.primary },
  // Toute la largeur de la carte : des cibles plus faciles à toucher, une par ligne.
  actions: { gap: spacing.s, paddingHorizontal: spacing.s, paddingBottom: spacing.s },
});
