import { Link } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { db } from '@/db/client';
import { listRooms } from '@/db/room-repository';
import { rooms } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { BackupSection } from '@/features/backup/BackupSection';
import { RemindersSection } from '@/features/reminders/RemindersSection';
import { ListItem } from '@/ui/ListItem';
import { Screen } from '@/ui/Screen';
import { useTabBarSpace } from '@/ui/TabBar';

export default function SettingsScreen() {
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const tabBarSpace = useTabBarSpace();
  const summary =
    allRooms.length === 0 ? 'Aucune pièce' : allRooms.map((room) => room.name).join(', ');

  return (
    <Screen title="Réglages">
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace + 16 }]}>
        <Link href="/rooms" asChild>
          <ListItem title="Pièces" subtitle={summary} />
        </Link>
        <RemindersSection />
        <BackupSection />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({ content: { gap: 12 } });
