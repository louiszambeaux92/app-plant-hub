import { useState } from 'react';

import { context, db } from '@/db/client';
import { openInfestation } from '@/db/infestation-repository';
import { toDay } from '@/domain/dates';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';

import { emptyPestForm, readPestForm } from './pest-form';
import { PestFields } from './PestFields';

interface Props {
  plant: { id: string; name: string };
  onClose: () => void;
  /** Après l'enregistrement, avant la fermeture. */
  onReported?: () => void;
}

/** Signalement d'un nuisible sans quitter l'écran où on arrose. */
export function ReportPestSheet({ plant, onClose, onReported }: Props) {
  const [form, setForm] = useState(emptyPestForm);
  const report = readPestForm(form);
  const save = () => {
    if (!report) return;
    openInfestation(db, context, plant.id, report, toDay(new Date()));
    onReported?.();
    onClose();
  };

  return (
    <Sheet title={`Nuisible sur ${plant.name}`} onClose={onClose}>
      <PestFields value={form} onChange={setForm} />
      <Button label="Signaler" disabled={!report} onPress={save} />
    </Sheet>
  );
}
