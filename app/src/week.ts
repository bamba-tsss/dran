// The year and the week goal. Pure functions, no phone APIs.
export const WEEKS = 50;
export const WORD_DAYS = 5;
/** With nothing due, this many flash cards also make a day count. */
export const CARDS_FOR_A_DAY = 10;
const START = new Date(2027, 0, 4); // Monday

export type Days = { done: string[]; day: string; count: number };
export const NO_DAYS: Days = { done: [], day: '', count: 0 };

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
// Rounded, because a day is 23 or 25 hours long when the clocks change.
const daysFromStart = (d: Date) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - START.getTime()) / 86400000);
const rawWeek = (d: Date) => Math.floor(daysFromStart(d) / 7) + 1;

/** 0 before the year starts, then 1 to 50. */
export const weekOf = (now: Date) => Math.min(WEEKS, Math.max(0, rawWeek(now)));
export const daysThisWeek = (days: Days, now: Date) => days.done.filter((k) => rawWeek(fromKey(k)) === rawWeek(now)).length;
/** For each of the 50 weeks: was the word goal met? */
export function wonWeeks(days: Days): boolean[] {
  const n = Array<number>(WEEKS).fill(0);
  for (const k of days.done) { const w = rawWeek(fromKey(k)); if (w >= 1 && w <= WEEKS) n[w - 1]++; }
  return n.map((x) => x >= WORD_DAYS);
}
/** The logbook week a moment belongs to. Before the year starts it is 0 or less. */
export const weekAt = (iso: string) => rawWeek(new Date(iso));

/** One more answer today. */
export function addAnswer(days: Days, now: Date): Days {
  const day = dayKey(now);
  return { ...days, day, count: (days.day === day ? days.count : 0) + 1 };
}
/**
 * The day counts once no word is left and today's unit is done.
 * task is "none" without a Claude key or when the week's five units are finished: then the words alone decide,
 * and when no word was due, ten flash cards.
 */
export function closeDay(days: Days, now: Date, left: number, free: boolean, task: 'none' | 'open' | 'done'): Days {
  const day = dayKey(now);
  const count = days.day === day ? days.count : 0;
  const counts = left === 0 && !days.done.includes(day) && (task === 'done' || (task === 'none' && count > 0 && (!free || count >= CARDS_FOR_A_DAY)));
  return counts ? { ...days, done: [...days.done, day] } : days;
}
