import { Link } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { db } from '@/db/client';
import { listRooms } from '@/db/room-repository';
import { rooms } from '@/db/schema';
import { useDatabaseQuery } from '@/db/use-database-query';
import { BackupSection } from '@/features/backup/BackupSection';
import { RemindersSection } from '@/features/reminders/RemindersSection';
import { ListItem } from '@/ui/ListItem';
import { HeaderLayout } from '@/ui/HeaderLayout';
import { useTabBarSpace } from '@/ui/TabBar';
import { spacing } from '@/ui/theme';

export default function SettingsScreen() {
  const allRooms = useDatabaseQuery(() => listRooms(db), [rooms]);
  const tabBarSpace = useTabBarSpace();
  const summary =
    allRooms.length === 0 ? 'Aucune pièce' : allRooms.map((room) => room.name).join(', ');

  return (
    <HeaderLayout title="Réglages">
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace + spacing.l }]}
      >
        <Link href="/rooms" asChild>
          <ListItem title="Pièces" subtitle={summary} icon="door" opensScreen />
        </Link>
        <RemindersSection />
        <BackupSection />
      </ScrollView>
    </HeaderLayout>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.m, paddingTop: spacing.l } });
