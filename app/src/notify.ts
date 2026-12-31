// The reminder on the phone. Set by the phone itself, so nothing goes over the internet.
import { requireOptionalNativeModule } from 'expo';
import { useEffect } from 'react';
import { AppState as Phone } from 'react-native';
import { UNITS } from './plan';
import { moments, type Remind } from './remind';
import type { T } from './strings';
import type { AppState } from './useApp';

/** An app installed before there were reminders gets this code as an update, but lacks the native part. There nothing is loaded or shown. */
export const canRemind = !!requireOptionalNativeModule('ExpoNotificationScheduler');
const lib = () => require('expo-notifications') as typeof import('expo-notifications');
const CHANNEL = 'remind';

/** Does the phone let Dran show messages? */
export const allowed = async () => (await lib().getPermissionsAsync()).granted;
/** Asks once. After a no, Android does not ask again, and only its settings help. */
export async function askAllowed(t: T): Promise<boolean> {
  await channel(t); // Android asks only when there is a channel.
  return (await lib().requestPermissionsAsync()).granted;
}
const channel = (t: T) => lib().setNotificationChannelAsync(CHANNEL, { name: t.remind, importance: lib().AndroidImportance.DEFAULT });

/** Android's own clock. Null when it was closed without choosing. */
export function pickTime(r: Remind): Promise<{ hour: number; minute: number } | null> {
  const { DateTimePickerAndroid } = require('@react-native-community/datetimepicker') as typeof import('@react-native-community/datetimepicker');
  return new Promise((yes, no) => DateTimePickerAndroid.open({
    mode: 'time', is24Hour: true, value: new Date(2027, 0, 15, r.hour, r.minute),
    onValueChange: (_, d) => yes({ hour: d.getHours(), minute: d.getMinutes() }),
    onDismiss: () => yes(null),
    onError: no,
  }));
}

/** What the reminder says: the text that comes next, by its name. */
function lineFor(app: AppState, t: T): string {
  const { pack } = app;
  const next = pack && pack.done.length < UNITS.length ? pack.texts[pack.done.length] : undefined;
  return next && app.task === 'open' ? t.remindNext(next.title) : t.remindAny;
}

let queue: Promise<unknown> = Promise.resolve();
/** Takes all old reminders away and sets the new ones. One run after the other, or two at once would set them twice. */
function set(t: T, body: string, at: Date[], isNew: () => boolean) {
  queue = queue.then(async () => {
    if (!isNew()) return;
    const n = lib();
    await n.cancelAllScheduledNotificationsAsync();
    if (!at.length) return;
    await channel(t);
    for (const date of at) await n.scheduleNotificationAsync({ content: { title: t.remindHead, body }, trigger: { type: n.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL } });
  }).catch(() => {}); // Tried again the next time the app opens or a part is done.
}

/** Keeps the reminders in step with the chosen time and with what is already done. */
export function useReminder(app: AppState, t: T) {
  const { remind, pace = 5 } = app.settings;
  const { days } = app;
  const body = lineFor(app, t);
  useEffect(() => {
    if (!canRemind) return;
    let on = true;
    const run = () => set(t, body, remind ? moments(remind, days, pace, new Date()) : [], () => on);
    run();
    const sub = Phone.addEventListener('change', (state) => {
      if (state !== 'active') return;
      run();
      // Whoever is here needs no reminder any more.
      lib().dismissAllNotificationsAsync().catch(() => {});
    });
    return () => { on = false; sub.remove(); };
  }, [remind, days, pace, body, t]);
}
