import { useState, type ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import type { InfestationReport } from '@/db/infestation-repository';
import { defaultFertilizerInterval, presetFertilizerIntervals } from '@/domain/fertilizer';
import { fertilizerChoiceOf } from '@/features/fertilizer/fertilizer-form';
import { emptyPestForm, readPestForm } from '@/features/pests/pest-form';
import { PestFields } from '@/features/pests/PestFields';
import {
  intervalDaysOf,
  maxIntervalDays,
  type IntervalChoice,
} from '@/features/plants/day-choices';
import { IntervalPicker } from '@/features/plants/IntervalPicker';
import { hasTypedText, presetIntervals } from '@/features/plants/plant-form';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { Sheet } from '@/ui/Sheet';
import { colors, fonts } from '@/ui/theme';

import { formatPlantCount } from './messages';

export type Setting =
  | { kind: 'watering'; intervalDays: number | null }
  | { kind: 'fertilizer'; intervalDays: number }
  | { kind: 'pest'; report: InfestationReport };

interface Props {
  kind: Setting['kind'];
  count: number;
  onApply: (setting: Setting) => void;
  onCancel: () => void;
}

const texts = {
  watering: {
    title: 'Vérification',
    label: 'Vérifier tous les',
    custom: 'Vérifier tous les combien de jours',
    effect: 'L’échéance repart de la dernière action de chaque plante.',
  },
  fertilizer: {
    title: 'Engrais',
    label: 'Engrais tous les',
    custom: 'Engrais tous les combien de jours',
    effect:
      'Ce réglage remplace celui des plantes déjà suivies et reprend les suivis suspendus. Le dernier apport est conservé.',
  },
};

/** Saisie d'un réglage commun aux plantes choisies, avec un récapitulatif avant d'appliquer. */
export function SelectionSettings({ kind, ...props }: Props) {
  if (kind === 'pest') return <PestSetting {...props} />;
  return <IntervalSetting kind={kind} {...props} />;
}

type SettingProps = Omit<Props, 'kind'>;

function IntervalSetting({
  kind,
  count,
  onApply,
  onCancel,
}: SettingProps & { kind: keyof typeof texts }) {
  const [value, setValue] = useState<IntervalChoice>(() =>
    kind === 'watering'
      ? { kind: 'preset', days: presetIntervals[0] }
      : fertilizerChoiceOf(defaultFertilizerInterval),
  );
  const days = intervalDaysOf(value);
  const error =
    days === undefined && hasTypedText(value)
      ? `Indiquez un nombre de jours entre 1 et ${maxIntervalDays}.`
      : undefined;
  const { title, label, custom, effect } = texts[kind];

  const apply = () => {
    if (days === undefined) return;
    if (kind === 'watering') onApply({ kind, intervalDays: days });
    else if (days !== null) onApply({ kind, intervalDays: days });
  };

  return (
    <SelectionSheet
      title={title}
      effect={effect}
      count={count}
      disabled={days === undefined}
      onApply={apply}
      onCancel={onCancel}
    >
      <Field label={label} error={error}>
        <IntervalPicker
          value={value}
          onChange={setValue}
          invalid={Boolean(error)}
          presets={kind === 'watering' ? presetIntervals : presetFertilizerIntervals}
          allowNone={kind === 'watering'}
          customLabel={custom}
        />
      </Field>
    </SelectionSheet>
  );
}

function PestSetting({ count, onApply, onCancel }: SettingProps) {
  const [form, setForm] = useState(emptyPestForm);
  const report = readPestForm(form);
  return (
    <SelectionSheet
      title="Nuisible"
      effect="Les plantes qui ont déjà une infestation en cours sont laissées telles quelles. Chaque infestation se clôture séparément."
      count={count}
      disabled={!report}
      onApply={() => report && onApply({ kind: 'pest', report })}
      onCancel={onCancel}
    >
      <PestFields value={form} onChange={setForm} />
    </SelectionSheet>
  );
}

interface SheetProps {
  title: string;
  /** Ce que l'application du réglage va changer. */
  effect: string;
  count: number;
  disabled: boolean;
  onApply: () => void;
  onCancel: () => void;
  children: ReactNode;
}

function SelectionSheet({
  title,
  effect,
  count,
  disabled,
  onApply,
  onCancel,
  children,
}: SheetProps) {
  return (
    <Sheet title={title} onClose={onCancel}>
      {children}
      <Text style={styles.effect}>{effect}</Text>
      <Button
        label={`Appliquer à ${formatPlantCount(count)}`}
        onPress={onApply}
        disabled={disabled}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  effect: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
});
