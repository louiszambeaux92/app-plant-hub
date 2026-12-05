/** Jour local sans heure, au format AAAA-MM-JJ. */
export type Day = string;

/** Ajoute un nombre entier de jours. Le calcul se fait en UTC pour ignorer les changements d'heure. */
export function addDays(day: Day, count: number): Day {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + count)).toISOString().slice(0, 10);
}
