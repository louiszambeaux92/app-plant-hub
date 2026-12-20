import { useCallback, useMemo } from 'react';

import { db } from '@/db/client';
import { customSpecies } from '@/db/schema';
import { listCustomSpecies } from '@/db/species-repository';
import { useDatabaseQuery } from '@/db/use-database-query';
import { resolveSpecies, type CustomSpecies, type SpeciesChoice } from '@/domain/catalog';

import catalog from '../../../assets/catalog/species.json';

/** Catalogue embarqué et mes espèces, avec la résolution d'un identifiant. */
export function useSpecies(): {
  custom: CustomSpecies[];
  speciesOf: (id: string | null) => SpeciesChoice | undefined;
} {
  const custom = useDatabaseQuery(() => listCustomSpecies(db), [customSpecies]);
  const speciesOf = useCallback(
    (id: string | null) => resolveSpecies(catalog, custom, id),
    [custom],
  );
  return useMemo(() => ({ custom, speciesOf }), [custom, speciesOf]);
}
