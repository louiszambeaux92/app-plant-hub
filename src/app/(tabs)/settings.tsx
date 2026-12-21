import { Link } from 'expo-router';

import { db } from '@/db/client';
import { listRooms } from '@/db/room-repository';
import { rooms } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { BackupSection } from '@/features/backup/BackupSection';
import { RemindersSection } from '@/features/reminders/RemindersSection';
import { ListItem } from '@/ui/ListItem';
import { Screen } from '@/ui/Screen';

export default function SettingsScreen() {
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const summary =
    allRooms.length === 0 ? 'Aucune pièce' : allRooms.map((room) => room.name).join(', ');

  return (
    <Screen title="Réglages">
      <Link href="/rooms" asChild>
        <ListItem title="Pièces" subtitle={summary} />
      </Link>
      <RemindersSection />
      <BackupSection />
    </Screen>
  );
}
