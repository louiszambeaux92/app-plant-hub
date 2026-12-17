import type { BackupData } from '@/domain/backup';

import { formatLastExport, importWarning } from './messages';

const data = (plants: number) =>
  ({
    exportedAt: '2027-01-01T12:00:00.000Z',
    plants: Array.from({ length: plants }),
  }) as BackupData;

it('dit quand a eu lieu le dernier export', () => {
  expect(formatLastExport(null, '2027-01-04')).toBe('Jamais exporté');
  expect(formatLastExport('2027-01-01', '2027-01-04')).toBe(
    'Dernier fichier préparé : il y a 3 jours',
  );
});

it('annonce le contenu du fichier et ce qui sera perdu', () => {
  expect(importWarning(data(2), 1, 3, '2027-01-02')).toBe(
    'Export (hier) : 2 plantes, 1 photo.\n\nTout ce qui est sur ce téléphone sera remplacé (3 plantes et l’historique), pièces comprises.',
  );
  expect(importWarning(data(1), 0, 0, '2027-01-01')).toContain(
    'Ce téléphone n’a pas encore de plante.',
  );
});
