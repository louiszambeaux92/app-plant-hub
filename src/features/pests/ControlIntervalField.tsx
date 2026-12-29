import { presetControlIntervals } from '@/domain/pests';
import {
  intervalDaysOf,
  maxIntervalDays,
  type IntervalChoice,
} from '@/features/plants/day-choices';
import { IntervalPicker } from '@/features/plants/IntervalPicker';
import { hasTypedText } from '@/features/plants/plant-form';
import { Field } from '@/ui/Field';

interface Props {
  value: IntervalChoice;
  onChange: (value: IntervalChoice) => void;
}

/** Rythme de contrôle d'une infestation. */
export function ControlIntervalField({ value, onChange }: Props) {
  const error =
    intervalDaysOf(value) === undefined && hasTypedText(value)
      ? `Indiquez un nombre de jours entre 1 et ${maxIntervalDays}.`
      : undefined;
  return (
    <Field label="Contrôler tous les" error={error}>
      <IntervalPicker
        value={value}
        onChange={onChange}
        invalid={Boolean(error)}
        presets={presetControlIntervals}
        allowNone={false}
        customLabel="Contrôler tous les combien de jours"
      />
    </Field>
  );
}
