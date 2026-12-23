import type { PlantSummary } from '@/db/plant-repository';
import type { FertilizerState } from '@/domain/fertilizer';

/** L'état de l'engrais d'une plante, pour les règles du domaine. */
export function fertilizerStateOf(plant: PlantSummary): FertilizerState {
  return {
    intervalDays: plant.fertilizerIntervalDays,
    active: plant.fertilizerActive === true,
    nextDue: plant.fertilizerNextDue,
  };
}
