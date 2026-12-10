import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { parseTimes } from '@/core/tools/meds';

export type Med = { id: string; name: string; dose: string; times: string; stock: number; critical: boolean };

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('meds', {
      name: 'Medicamente',
      // eslint-disable-next-line import/namespace -- re-exported enum the resolver misses
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Local daily alarms, no network needed. Replaces all previously scheduled ones. */
export async function scheduleMeds(meds: Med[], title: string): Promise<boolean> {
  if (!(await ensurePermission())) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const m of meds) {
    for (const t of parseTimes(m.times)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: `💊 ${title}`, body: `${m.name}${m.dose ? ` · ${m.dose}` : ''}` },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: t.hour, minute: t.minute, channelId: 'meds' },
      });
    }
  }
  return true;
}
