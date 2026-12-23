import { presetFertilizerIntervals } from '@/domain/fertilizer';
import { IntervalPicker } from '@/features/plants/IntervalPicker';
import { LastWateredPicker } from '@/features/plants/LastWateredPicker';
import { hasTypedText } from '@/features/plants/plant-form';
import { Field } from '@/ui/Field';

import { readFertilizerForm, type FertilizerFormValues } from './fertilizer-form';

interface Props {
  value: FertilizerFormValues;
  onChange: (value: FertilizerFormValues) => void;
  /** Faux pour un suivi déjà actif : le dernier apport vient alors de l'historique. */
  askLastFed: boolean;
}

/** Rythme de l'engrais et dernier apport. */
export function FertilizerFields({ value, onChange, askLastFed }: Props) {
  const { errors } = readFertilizerForm(value);
  const intervalError = hasTypedText(value.interval) ? errors?.interval : undefined;
  const lastFedError = hasTypedText(value.lastFed) ? errors?.lastFed : undefined;

  return (
    <>
      <Field label="Engrais tous les" error={intervalError}>
        <IntervalPicker
          value={value.interval}
          onChange={(interval) => onChange({ ...value, interval })}
          invalid={Boolean(intervalError)}
          presets={presetFertilizerIntervals}
          allowNone={false}
          customLabel="Engrais tous les combien de jours"
        />
      </Field>
      {askLastFed && (
        <Field label="Dernier apport" error={lastFedError}>
          <LastWateredPicker
            value={value.lastFed}
            onChange={(lastFed) => onChange({ ...value, lastFed })}
            invalid={Boolean(lastFedError)}
            daysLabel="Engrais donné il y a combien de jours"
          />
        </Field>
      )}
    </>
  );
}
