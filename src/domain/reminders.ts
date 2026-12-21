import { addDays, type Day } from './dates';
import { groupDueByRoom, type DueCandidate } from './today';

/** Nombre de jours planifiés à l'avance : le texte d'une notification est figé à sa planification. */
export const reminderHorizonDays = 14;

/** Heures proposées dans les réglages. */
export const presetReminderHours = [9, 12, 18, 20] as const;

export interface ReminderTime {
  hour: number;
  minute: number;
}

export const defaultReminderTime: ReminderTime = { hour: 9, minute: 0 };

/** Pièces dans l'ordre choisi dans les réglages. */
export interface ReminderRoom {
  id: string;
  name: string;
}

/** Notification à planifier ; `kind` dit ce que fait un appui dessus. */
export interface PlannedReminder extends ReminderTime {
  day: Day;
  title: string;
  body: string;
  kind: 'round' | 'generic';
}

export const reminderTitle = 'Coucou, les plantes !';
export const genericReminderBody = 'Vos plantes ont besoin d’attention : ouvrez Canopals !';
const noRoomName = 'Sans pièce';
/** Au-delà, les pièces suivantes sont résumées (« et 2 autres pièces »). */
const maxRoomsListed = 3;

/** « Une plante vous attend » ou « 5 plantes vous attendent ». */
function waiting(count: number): string {
  return count === 1 ? 'Une plante vous attend' : `${count} plantes vous attendent`;
}

/**
 * Texte d'une notification pour les plantes à voir, pièce par pièce.
 * Les noms de pièces sont libres : on les liste après « : » plutôt que de les mettre dans une
 * phrase, où l'article (« le Salon », « la Chambre ») ne pourrait pas s'accorder.
 */
export function reminderBody(rooms: { name: string; count: number }[]): string {
  const total = rooms.reduce((sum, room) => sum + room.count, 0);
  if (rooms.length === 1) return `${waiting(total)} : ${rooms[0].name}.`;
  const label = (room: { name: string; count: number }) => `${room.name} (${room.count})`;
  if (rooms.length <= maxRoomsListed) {
    return `${waiting(total)} : ${rooms.map(label).join(', ')}.`;
  }
  const shown = rooms.slice(0, maxRoomsListed - 1);
  const others = rooms.length - shown.length;
  return `${waiting(total)} : ${shown.map(label).join(', ')} et ${others} autres pièces.`;
}

/**
 * Notifications des 14 prochains jours : une par jour où au moins une plante est à voir, à l'heure
 * choisie, puis un rappel générique le 15e jour pour ne pas se taire si l'application reste fermée.
 * Une plante pas notée reste à voir les jours suivants, donc elle compte chaque jour.
 * `minutesNow` : minutes écoulées depuis minuit ; l'heure du jour même déjà passée est sautée.
 */
export function planReminders(
  plants: DueCandidate[],
  rooms: readonly ReminderRoom[],
  today: Day,
  minutesNow: number,
  time: ReminderTime,
): PlannedReminder[] {
  const roomIds = rooms.map((room) => room.id);
  const nameOf = (roomId: string | null) =>
    rooms.find((room) => room.id === roomId)?.name ?? noRoomName;
  const planned: PlannedReminder[] = [];
  for (let offset = 0; offset < reminderHorizonDays; offset++) {
    if (offset === 0 && time.hour * 60 + time.minute <= minutesNow) continue;
    const day = addDays(today, offset);
    const groups = groupDueByRoom(plants, roomIds, day);
    if (groups.length === 0) continue;
    const body = reminderBody(
      groups.map((group) => ({ name: nameOf(group.roomId), count: group.plants.length })),
    );
    planned.push({ day, ...time, title: reminderTitle, body, kind: 'round' });
  }
  planned.push({
    day: addDays(today, reminderHorizonDays),
    ...time,
    title: reminderTitle,
    body: genericReminderBody,
    kind: 'generic',
  });
  return planned;
}

/** « 9 h » ou « 9 h 30 ». */
export function formatReminderTime({ hour, minute }: ReminderTime): string {
  return minute === 0 ? `${hour} h` : `${hour} h ${String(minute).padStart(2, '0')}`;
}

/** Vrai si c'est une heure proposée telle quelle (9 h, 12 h, 18 h ou 20 h). */
export function isPresetTime({ hour, minute }: ReminderTime): boolean {
  return minute === 0 && (presetReminderHours as readonly number[]).includes(hour);
}

/** Décale l'heure de `minutes` minutes, en restant dans la journée (23 h 55 + 10 → 0 h 05). */
export function shiftReminderTime(time: ReminderTime, minutes: number): ReminderTime {
  const total = (((time.hour * 60 + time.minute + minutes) % 1440) + 1440) % 1440;
  return { hour: Math.floor(total / 60), minute: total % 60 };
}
