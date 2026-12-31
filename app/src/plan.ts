// The week: one topic, five units, and what the code measures. Pure functions, no phone APIs.
import type { Gap } from './ears.ts';
import type { Feel, Fit } from './level.ts';
import type { Info, Word } from './memory.ts';

export type Line = { who: string; text: string };
export type Question = { ask: string; options: string[]; right: number };
export type Text = { title: string; lines: Line[]; questions: Question[]; words: string[];
  /** How hard it was written. Missing in texts from before the app adapted. */
  step?: number;
  /** In the German of books, because the person asked for it. False: as people talk. Missing in texts from before the app knew the difference. */
  written?: boolean;
  /** Rewritten, because the first version was too hard. */
  easier?: boolean };
export type Pack = {
  /** Counts the topics. */ week: number; topic: string; texts: Text[];
  /** First line of the talk, the message to write, the claim to argue about, the opinion to write. */
  talk: string; message: string; debate: string; opinion: string;
  soFar: string;
  /** The days on which a unit was finished, one per unit. */
  done: string[];
  /** Days of units finished under the topic before, when both fall on one day. */
  early?: string[];
  /** The text of the current unit is already understood. */
  half: boolean;
};
/** How many units were finished on a day, under this topic and the one before. */
export const unitsOn = (p: Pack | null, day: string) => (p ? [...(p.early ?? []), ...p.done].filter((k) => k === day).length : 0);
export type Task = 'talk' | 'message' | 'retell' | 'debate' | 'opinion';
/** Every week trains all four skills. A unit is one text and one time to use it. */
export const UNITS: { mode: 'listen' | 'read'; task: Task }[] = [
  { mode: 'listen', task: 'talk' }, { mode: 'listen', task: 'message' }, { mode: 'listen', task: 'retell' }, { mode: 'read', task: 'debate' }, { mode: 'listen', task: 'opinion' },
];
export const skillOf = (task: Task): 'speak' | 'write' => (task === 'message' || task === 'opinion' ? 'write' : 'speak');
export const TURNS = 6;

/** `wrong`: a real mistake. Otherwise it was right, and only sounds unusual. Missing in older entries. */
export type Pair = { said: string; natural: string; wrong?: boolean; /** The earlier mistake it repeats. */ point?: string };
export type Entry = {
  at: string; kind: 'words' | 'listen' | 'read' | 'speak' | 'write'; secs: number;
  right?: number; of?: number; wpm?: number; words?: number; help?: number; text?: string; better?: Pair[];
  /** How it felt, how it compares with the person's step, whether the text had to be made easier, the step found by a test. */
  feel?: Feel; fit?: Fit; easier?: boolean; step?: number;
  /** How much of what they heard they say they understood, in percent. Questions they answered with "I don't know"; these are not in `right`. */
  got?: number; unsure?: number;
  /** Words they said in another language, because the German one was missing. */
  gaps?: Gap[];
  /** Earlier mistakes that were right this time. */
  good?: string[];
  /** A text the person brought. */
  own?: boolean;
  /** Part of a test, not of a normal week. */
  test?: boolean;
  /** The recording, on this phone only. */
  uri?: string;
};

export const tokens = (text: string) => text.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) ?? [];
export const countWords = (text: string) => tokens(text).length;
export const perMinute = (words: number, secs: number) => (secs > 0 ? Math.round((words * 60) / secs) : 0);
export const sentences = (text: string) => (text.match(/[^.!?…]+(?:[.!?…]+[“”"»)]*|$)/g) ?? [text]).map((x) => x.trim()).filter(Boolean);

/** A text sentence by sentence, as it is read aloud. The second person who speaks gets the second voice. */
export function partsOf(x: Text): { text: string; line: number; second: boolean }[] {
  const one = x.lines.find((l) => l.who)?.who;
  const two = x.lines.find((l) => l.who && l.who !== one)?.who;
  return x.lines.flatMap((l, line) => sentences(l.text).map((text) => ({ text, line, second: !!two && l.who === two })));
}

const low = (t: string) => ` ${tokens(t.toLowerCase()).join(' ')} `;
const forms = (i: Info) => [i.word.replace(/^(der|die|das|sich) /, ''), ...i.sentences.map((x) => x.hit)];
/** Which known words did the person say or write on their own? */
export function usedIn(words: Word[], text: string): Word[] {
  const all = low(text);
  return words.filter((w) => w.info && w.startedAt && forms(w.info).some((f) => f.trim().length > 2 && all.includes(low(f))));
}
/** Words from a text that the person does not have yet. */
export function newWords(words: Word[], found: string[]): string[] {
  const bare = (x: string) => x.toLowerCase().replace(/^(der|die|das|sich) /, '').trim();
  const have = new Set(words.flatMap((w) => [bare(w.typed), ...(w.info ? [bare(w.info.word)] : [])]));
  return found.filter((x) => { const b = bare(x); if (!b || have.has(b)) return false; have.add(b); return true; });
}

type Bit = { text: string; off: boolean };
/** Which words change from one sentence to the other? Everything else is the same in both. */
export function differ(said: string, natural: string): { said: Bit[]; natural: Bit[] } {
  const [a, b] = [said, natural].map((x) => x.split(/\s+/).filter(Boolean));
  const [x, y] = [a, b].map((l) => l.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')));
  const best = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i][j] = x[i] === y[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const [left, right] = [a, b].map((l) => l.map((text) => ({ text, off: true })));
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (x[i] === y[j]) { left[i++].off = false; right[j++].off = false; } else if (best[i + 1][j] >= best[i][j + 1]) i++; else j++;
  }
  return { said: left, natural: right };
}
/** What a talk leaves in the log. */
export function spokenEntry(said: { text: string; secs: number }[], help?: number): Omit<Entry, 'at'> {
  const text = said.map((x) => x.text).join('\n');
  const spoken = said.filter((x) => x.secs);
  return {
    kind: 'speak', text, words: countWords(text), help,
    wpm: spoken.length ? perMinute(countWords(spoken.map((x) => x.text).join(' ')), spoken.reduce((a, x) => a + x.secs, 0)) : undefined,
    // The other side's turns take time too: about as long as the person's own.
    secs: said.reduce((a, x) => a + (x.secs || 45), 0) * 2,
  };
}

const mean = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : null);
const some = (list: (number | undefined)[]) => list.filter((x): x is number => x !== undefined);
export type Sums = { got: number | null; unsure: number | null; minutes: number; listen: number | null; read: number | null; readRight: number | null; speak: number | null; write: number | null };
/** Percent right for listening, words a minute for reading and speaking, words per text for writing. */
export function sums(log: Entry[]): Sums {
  const of = (kind: Entry['kind']) => log.filter((e) => e.kind === kind);
  const right = (list: Entry[]) => { const a = list.filter((e) => e.of); const n = a.reduce((x, e) => x + e.of!, 0); return n ? Math.round((100 * a.reduce((x, e) => x + (e.right ?? 0), 0)) / n) : null; };
  return {
    got: mean(some(of('listen').map((e) => e.got))),
    unsure: log.some((e) => e.unsure !== undefined) ? log.reduce((a, e) => a + (e.unsure ?? 0), 0) : null,
    minutes: Math.round(log.reduce((a, e) => a + e.secs, 0) / 60),
    listen: right(of('listen')), readRight: right(of('read')), read: mean(some(of('read').map((e) => e.wpm))), speak: mean(some(of('speak').map((e) => e.wpm))), write: mean(some(of('write').map((e) => e.words))),
  };
}
/** Up to three natural sentences to take into the next week, the latest first. */
export const keepers = (log: Entry[]) => log.flatMap((e) => e.better ?? []).slice(-3).reverse();
/** A test at the start, then speaking and writing again every 30 days. */
export function testDue(log: Entry[], now: Date): 'first' | 'again' | null {
  const last = log.filter((e) => e.test && e.kind === 'write').pop();
  if (!last) return 'first';
  return now.getTime() - new Date(last.at).getTime() >= 30 * 86400000 ? 'again' : null;
}

/** The names under which a half-done piece is kept. */
export const placeOf = (part: 'text' | 'again' | 'pick' | 'retell' | 'write', what: string) => `${part}/${what}`;
/** Keeps the last few places only. No data forgets the place; nothing to change gives null. */
export function withPlace(places: Record<string, unknown>, id: string, data: unknown): Record<string, unknown> | null {
  if (!data && !(id in places)) return null;
  const others = Object.entries(places).filter(([k]) => k !== id);
  return Object.fromEntries(data ? [...others.slice(-4), [id, data]] : others);
}
