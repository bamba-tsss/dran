// What keeps going wrong, until it stays right. Worked out from the corrections alone. Pure functions, no phone APIs.
import type { Entry } from './plan.ts';
import { dayKey } from './week.ts';

/** One thing that goes wrong, however the sentence around it looks. `days`: on which it was right since the last time it was wrong. */
export type Weak = { id: string; said: string; right: string; times: number; at: string; days: string[] };
/** On this many different days it must be right. */
export const DAYS = 3;

export function weakPoints(log: Entry[]): Weak[] {
  const all = new Map<string, Weak>();
  for (const e of log) {
    const again = new Set<string>();
    (e.better ?? []).forEach((p, i) => {
      if (!p.wrong) return;
      const id = p.point && all.has(p.point) ? p.point : `${e.at}#${i}`;
      // Twice in one talk is still one time.
      const times = (all.get(id)?.times ?? 0) + (again.has(id) ? 0 : 1);
      again.add(id);
      all.set(id, { id, said: p.said, right: p.natural, times, at: e.at, days: [] });
    });
    const day = dayKey(new Date(e.at));
    for (const id of e.good ?? []) {
      const w = all.get(id);
      if (w && !again.has(id) && !w.days.includes(day)) all.set(id, { ...w, days: [...w.days, day] });
    }
  }
  return [...all.values()];
}
const back = (w: Weak) => w.times > 1;
const late = (a: Weak, b: Weak) => b.at.localeCompare(a.at);
/** Came back at least once and is not right on three days yet. The most frequent first. */
export const openPoints = (log: Entry[]) => weakPoints(log).filter((w) => back(w) && w.days.length < DAYS).sort((a, b) => b.times - a.times || late(a, b));
export const donePoints = (log: Entry[]) => weakPoints(log).filter((w) => back(w) && w.days.length >= DAYS).sort(late);
/** What a new correction is compared with: first what keeps coming back, then the latest. */
export function compareWith(log: Entry[], most = 20): Weak[] {
  const open = openPoints(log);
  return [...open, ...weakPoints(log).filter((w) => !open.some((o) => o.id === w.id)).sort(late)].slice(0, most);
}
/** For the texts and talks of the week: what they should come back to. What stays right is left out. */
export const focus = (log: Entry[], most = 8) => compareWith(log, 999).filter((w) => w.days.length < DAYS).slice(0, most).map((w) => ({ said: w.said, right: w.right }));
