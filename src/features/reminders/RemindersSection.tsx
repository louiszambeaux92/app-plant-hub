import { useEffect, useState } from 'react';
import { AppState, Linking, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { db } from '@/db/client';
import {
  formatReminderTime,
  isPresetTime,
  presetReminderHours,
  shiftReminderTime,
  type ReminderTime,
} from '@/domain/reminders';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { colors, fonts, radius, spacing } from '@/ui/theme';

import { notificationsAllowed, requestNotificationsPermission } from './notifications';
import {
  readReminderSettings,
  saveReminderSettings,
  type ReminderSettings,
} from './reminder-settings';
import { syncReminders } from './sync-reminders';

const blockedMessage =
  'Les notifications sont bloquées pour Canopals. Vous pouvez les autoriser dans les réglages d’Android.';

const failedMessage =
  'Les rappels n’ont pas pu être activés sur ce téléphone. Réessayez, et si le problème continue, signalez-le.';

/** Pas de réglage de l'heure libre : 5 minutes. */
const minuteStep = 5;

/** Un nombre à changer avec « − » et « + ». */
function Stepper({
  label,
  value,
  onLess,
  onMore,
}: {
  label: string;
  value: string;
  onLess: () => void;
  onMore: () => void;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} moins`}
        onPress={onLess}
        style={styles.stepButton}
      >
        <Text style={styles.stepSign}>−</Text>
      </Pressable>
      <Text accessibilityLabel={`${label} : ${value}`} style={styles.stepValue}>
        {value}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} plus`}
        onPress={onMore}
        style={styles.stepButton}
      >
        <Text style={styles.stepSign}>+</Text>
      </Pressable>
    </View>
  );
}

/**
 * Rappel quotidien : interrupteur, heure et permission. Autonome, pour que l'onboarding puisse
 * le reprendre tel quel (voir le backlog).
 */
export function RemindersSection() {
  const [settings, setSettings] = useState<ReminderSettings>(readReminderSettings);
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [custom, setCustom] = useState(() => !isPresetTime(readReminderSettings()));

  // Les notifications ont pu être bloquées depuis les réglages d'Android.
  const { enabled } = settings;
  useEffect(() => {
    if (!enabled) return;
    const check = () => notificationsAllowed().then((allowed) => setBlocked(!allowed));
    check();
    // Au retour des réglages d'Android, le message se met à jour.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, [enabled]);

  const apply = (next: ReminderSettings) => {
    saveReminderSettings(next);
    setSettings(next);
    syncReminders(db).catch(() => setBlocked(true));
  };

  const toggle = async (enabled: boolean) => {
    if (!enabled) {
      setBlocked(false);
      apply({ ...settings, enabled: false });
      return;
    }
    setFailed(false);
    try {
      const allowed = await requestNotificationsPermission();
      setBlocked(!allowed);
      if (allowed) apply({ ...settings, enabled: true });
    } catch {
      setFailed(true);
    }
  };

  const setTime = (time: ReminderTime) => apply({ ...settings, ...time });

  return (
    <View style={styles.section}>
      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.title}>Rappels</Text>
          <Text style={styles.subtitle}>Me prévenir quand des plantes m’attendent</Text>
        </View>
        <Switch
          accessibilityLabel="Rappels"
          value={settings.enabled}
          onValueChange={toggle}
          trackColor={{ true: colors.primary }}
        />
      </View>
      {failed && (
        <Text accessibilityRole="alert" style={styles.blocked}>
          {failedMessage}
        </Text>
      )}
      {blocked && (
        <>
          <Text accessibilityLiveRegion="polite" style={styles.blocked}>
            {blockedMessage}
          </Text>
          <Button
            label="Ouvrir les réglages"
            variant="soft"
            onPress={() => Linking.openSettings()}
          />
        </>
      )}
      {settings.enabled && !blocked && (
        <>
          <Text style={styles.question}>À quelle heure ?</Text>
          <View style={styles.chips}>
            {presetReminderHours.map((hour) => (
              <Chip
                key={hour}
                label={`${hour} h`}
                selected={!custom && settings.hour === hour && settings.minute === 0}
                onPress={() => {
                  setCustom(false);
                  setTime({ hour, minute: 0 });
                }}
              />
            ))}
            <Chip
              label={custom ? `Autre heure : ${formatReminderTime(settings)}` : 'Autre heure…'}
              selected={custom}
              onPress={() => setCustom(true)}
            />
          </View>
          {custom && (
            <View style={styles.custom}>
              <Stepper
                label="Heure"
                value={`${settings.hour} h`}
                onLess={() => setTime(shiftReminderTime(settings, -60))}
                onMore={() => setTime(shiftReminderTime(settings, 60))}
              />
              <Stepper
                label="Minutes"
                value={String(settings.minute).padStart(2, '0')}
                onLess={() =>
                  setTime({
                    ...settings,
                    minute: (settings.minute - minuteStep + 60) % 60,
                  })
                }
                onMore={() => setTime({ ...settings, minute: (settings.minute + minuteStep) % 60 })}
              />
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.m,
    padding: spacing.l,
    borderRadius: radius.m,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  rowText: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  question: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s },
  custom: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xl },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.m },
  stepButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.soft,
  },
  stepSign: { fontFamily: fonts.bold, fontSize: 20, color: colors.primary },
  stepValue: {
    minWidth: 48,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
    textAlign: 'center',
  },
  blocked: { fontFamily: fonts.regular, fontSize: 14, color: colors.error },
});
