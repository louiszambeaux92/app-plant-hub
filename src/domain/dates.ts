/** Jour local sans heure, au format AAAA-MM-JJ. */
export type Day = string;

/** Ajoute un nombre entier de jours. Le calcul se fait en UTC pour ignorer les changements d'heure. */
export function addDays(day: Day, count: number): Day {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + count)).toISOString().slice(0, 10);
}

/** Jour local d'un instant, selon le fuseau du téléphone. */
export function toDay(date: Date): Day {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Millisecondes jusqu'au prochain minuit local, plus une seconde de marge. */
export function msUntilNextDay(now: Date): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return midnight.getTime() - now.getTime() + 1000;
}

/** Nombre de jours de « from » à « to » (négatif si « to » est avant). */
export function daysBetween(from: Day, to: Day): number {
  const utc = (day: Day) => {
    const [year, month, date] = day.split('-').map(Number);
    return Date.UTC(year, month - 1, date);
  };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}
