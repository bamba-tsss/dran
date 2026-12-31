// The course, its pace, and the calendar weeks of the reports. Pure functions, no phone APIs.
/** How many cards there are. */
export const WEEKS = 50;
/** Without Claude and with nothing due, this many flash cards also count as a part. */
export const CARDS_FOR_A_DAY = 10;

/** `done` holds the day of every finished part, so a day with two parts is in it twice. */
export type Days = { done: string[]; day: string; count: number;
  /** The last day on which the words were finished before the text was opened. What is added later that day waits until tomorrow, so a finished stage never opens again. */
  words?: string };
export const NO_DAYS: Days = { done: [], day: '', count: 0 };

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
/** The Monday of the week a day belongs to. */
export const mondayOf = (d: Date) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
/** Week 1 is the week in which somebody really began, whatever was planned. `at`: every day or moment something was done. */
export function firstMonday(at: string[], planned: string | undefined, now: Date): string {
  const days = at.map((x) => mondayOf(x.length > 10 ? new Date(x) : fromKey(x)));
  return [...days, planned ?? mondayOf(now)].sort()[0];
}
let start = fromKey('2026-12-28');
export const startYear = (key?: string) => { if (key) start = fromKey(key); };
// Rounded, because a day is 23 or 25 hours long when the clocks change.
const daysFromStart = (d: Date) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - start.getTime()) / 86400000);
const rawWeek = (d: Date) => Math.floor(daysFromStart(d) / 7) + 1;
/** Calendar weeks, from Monday to Sunday. Only the reports count in them, never the cards. */
export const weekOf = (now: Date) => Math.max(1, rawWeek(now));
export const weekAt = (iso: string) => rawWeek(new Date(iso));

// The course: 50 cards of five parts each. A card is won by its parts, however long they take.
export const PARTS = 5;
export const ALL = WEEKS * PARTS;
export const cardsWon = (days: Days) => Math.min(WEEKS, Math.floor(days.done.length / PARTS));
/** The card being worked on and how many of its parts are done. After the last one it stays there. */
export function place(days: Days): { card: number; parts: number; over: boolean } {
  const won = cardsWon(days);
  return won === WEEKS ? { card: WEEKS, parts: PARTS, over: true } : { card: won + 1, parts: days.done.length % PARTS, over: false };
}
export const partsToday = (days: Days, now: Date) => days.done.filter((k) => k === dayKey(now)).length;
export const partsThisWeek = (days: Days, now: Date) => days.done.filter((k) => mondayOf(fromKey(k)) === mondayOf(now)).length;

/** Parts in a week: one on five days, one every day, or two on five days. */
export const PACES = [5, 7, 10] as const;
export type Pace = (typeof PACES)[number];
export const perDay = (pace: Pace) => (pace > 7 ? 2 : 1);
/** Enough for today, or for this week? Going on is always allowed. */
export const enough = (days: Days, pace: Pace, now: Date) => partsToday(days, now) >= perDay(pace) || partsThisWeek(days, now) >= pace;
/** When the last card is won at this pace, counted from what is really left. */
export const finish = (days: Days, pace: Pace, now: Date) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + Math.ceil((Math.max(0, ALL - days.done.length) / pace) * 7));

/** The text is being opened. With no word left, the words of this day are over. */
export const closeWords = (days: Days, left: number, now: Date): Days => (left || days.words === dayKey(now) ? days : { ...days, words: dayKey(now) });
export const wordsOver = (days: Days, now: Date) => days.words === dayKey(now);

/** One more answer today. */
export function addAnswer(days: Days, now: Date): Days {
  const day = dayKey(now);
  return { ...days, day, count: (days.day === day ? days.count : 0) + 1 };
}
/**
 * A part counts once no word is left and a unit is done that was not counted yet. Two units on one day are two parts.
 * `alone`: without Claude there are no units. Then the words decide, once a day, and when no word was due, ten flash cards.
 */
export function closeDay(days: Days, now: Date, left: number, free: boolean, units: number, alone: boolean): Days {
  const day = dayKey(now);
  const count = days.day === day ? days.count : 0;
  const had = partsToday(days, now);
  const more = left > 0 ? 0 : units > had ? units - had : alone && !had && count > 0 && (!free || count >= CARDS_FOR_A_DAY) ? 1 : 0;
  return more ? { ...days, done: [...days.done, ...Array<string>(more).fill(day)] } : days;
}
