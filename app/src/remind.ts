// When the app reminds somebody of the day's part. Pure functions, no phone APIs.
import { enough, type Days, type Pace } from './week.ts';

/** `days`: 0 is Monday, 6 is Sunday. */
export type Remind = { hour: number; minute: number; days: number[] };
/** So far ahead reminders are set. Every time the app is opened they are set anew, so after a month without it they end by themselves. */
export const AHEAD = 30;

/** Until somebody chooses: the evening, on as many days as their pace asks for. */
export const firstRemind = (pace: Pace): Remind => ({ hour: 19, minute: 0, days: pace === 7 ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4] });
export const timeOf = (r: Remind) => `${String(r.hour).padStart(2, '0')}:${String(r.minute).padStart(2, '0')}`;
/** One day more or less. The last one stays: without any day it would be switched off, and that has its own button. */
export function toggleDay(r: Remind, day: number): Remind {
  const days = r.days.includes(day) ? r.days.filter((x) => x !== day) : [...r.days, day].sort((a, b) => a - b);
  return days.length ? { ...r, days } : r;
}
/** The moments to remind at. None on a day, or in a week, that already has its parts. */
export function moments(r: Remind, done: Days, pace: Pace, now: Date): Date[] {
  return Array.from({ length: AHEAD }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, r.hour, r.minute))
    .filter((d) => d > now && r.days.includes((d.getDay() + 6) % 7) && !enough(done, pace, d));
}
