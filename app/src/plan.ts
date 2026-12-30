// The week: one topic, five units, and what the code measures. Pure functions, no phone APIs.
import type { Info, Word } from './memory.ts';

export type Line = { who: string; text: string };
export type Question = { ask: string; options: string[]; right: number };
export type Text = { title: string; lines: Line[]; questions: Question[]; words: string[] };
export type Pack = {
  week: number; topic: string; texts: Text[];
  /** First line of the talk, the message to write, the claim to argue about, the opinion to write. */
  talk: string; message: string; debate: string; opinion: string;
  soFar: string;
  /** The days on which a unit was finished, one per unit. */
  done: string[];
  /** The text of the current unit is already understood. */
  half: boolean;
};
export type Task = 'talk' | 'message' | 'retell' | 'debate' | 'opinion';
/** Every week trains all four skills. A unit is one text and one time to use it. */
export const UNITS: { mode: 'listen' | 'read'; task: Task }[] = [
  { mode: 'listen', task: 'talk' }, { mode: 'listen', task: 'message' }, { mode: 'listen', task: 'retell' }, { mode: 'read', task: 'debate' }, { mode: 'listen', task: 'opinion' },
];
export const skillOf = (task: Task): 'speak' | 'write' => (task === 'message' || task === 'opinion' ? 'write' : 'speak');
/** The same story told three times, each time faster. */
export const ROUNDS = [180, 120, 60];
export const TURNS = 6;
export const MIN_WORDS = 40;

export type Pair = { said: string; natural: string };
export type Entry = {
  at: string; kind: 'words' | 'listen' | 'read' | 'speak' | 'write'; secs: number;
  right?: number; of?: number; wpm?: number; words?: number; help?: number; text?: string; better?: Pair[];
  /** Part of a test, not of a normal week. */
  test?: boolean;
  /** The recording, on this phone only. */
  uri?: string;
};

export const tokens = (text: string) => text.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) ?? [];
export const countWords = (text: string) => tokens(text).length;
export const perMinute = (words: number, secs: number) => (secs > 0 ? Math.round((words * 60) / secs) : 0);
export const sentences = (text: string) => (text.match(/[^.!?…]+(?:[.!?…]+[“”"»)]*|$)/g) ?? [text]).map((x) => x.trim()).filter(Boolean);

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

const mean = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : null);
const some = (list: (number | undefined)[]) => list.filter((x): x is number => x !== undefined);
export type Sums = { minutes: number; listen: number | null; read: number | null; readRight: number | null; speak: number | null; write: number | null };
/** Percent right for listening, words a minute for reading and speaking, words per text for writing. */
export function sums(log: Entry[]): Sums {
  const of = (kind: Entry['kind']) => log.filter((e) => e.kind === kind);
  const right = (list: Entry[]) => { const a = list.filter((e) => e.of); const n = a.reduce((x, e) => x + e.of!, 0); return n ? Math.round((100 * a.reduce((x, e) => x + (e.right ?? 0), 0)) / n) : null; };
  return {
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
export const placeOf = (part: 'text' | 'pick' | 'retell' | 'write', what: string) => `${part}/${what}`;
/** Keeps the last few places only. No data forgets the place; nothing to change gives null. */
export function withPlace(places: Record<string, unknown>, id: string, data: unknown): Record<string, unknown> | null {
  if (!data && !(id in places)) return null;
  const others = Object.entries(places).filter(([k]) => k !== id);
  return Object.fromEntries(data ? [...others.slice(-4), [id, data]] : others);
}
