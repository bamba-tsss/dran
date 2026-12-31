// What the app remembers about each word, and what to train next. Pure functions, no phone APIs.
import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs';

export type Sentence = { text: string; hit: string };
export type Info = { word: string; plural: string; german: string; portuguese: string; sentences: Sentence[] };
export type Side = 'understand' | 'say';
export type Word = {
  id: string;
  typed: string;
  place: string;
  /** The sentence it was marked in, so Claude explains that meaning. */
  from?: string;
  addedAt: string;
  info: Info | null;
  /** Set when Claude could not tell which word was meant. */
  unclear?: boolean;
  startedAt?: string;
  understand?: Card;
  say?: Card;
  forgot: number;
  /** Suggested by the app, not heard by the person. */
  fromApp?: boolean;
  /** When the person last said or wrote it without help. */
  used?: string;
};
export type Grade = 'no' | 'almost' | 'yes';
export type Kind = 'meet' | 'read' | 'listen' | 'recall' | 'write';
export type Step = { id: string; side: Side; kind: Kind; retry?: boolean };
export type Filter = 'mixed' | 'week' | 'hard';

export const NEW_PER_DAY = 8;
/** With this many reviews waiting, no new words are added. */
export const TOO_MANY = 40;
export const HARD_AFTER = 4;
const scheduler = fsrs({ enable_short_term: false, enable_fuzz: false, request_retention: 0.9 });
const RATING = { no: Rating.Again, almost: Rating.Hard, yes: Rating.Good } as const;

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const sameDay = (a: string | Date, b: Date) => day(new Date(a)).getTime() === day(b).getTime();
const isDue = (c: Card | undefined, now: Date) => !!c && new Date(c.due) < addDays(now, 1);
const seenToday = (w: Word, now: Date) => [w.understand, w.say].some((c) => c?.last_review && sameDay(c.last_review, now));
const recall = (c: Card, now: Date) => (c.last_review ? Number(scheduler.retrievability(c, now)) : 0);

function step(w: Word, side: Side): Step {
  const odd = (w[side]?.reps ?? 0) % 2 === 1;
  return { id: w.id, side, kind: side === 'understand' ? (odd ? 'listen' : 'read') : odd ? 'write' : 'recall' };
}

/** Reviews first, then today's share of new words, oldest capture first. `over`: the words of this day are finished, and nothing is added to them. */
export function todayQueue(words: Word[], now: Date, over = false): { reviews: Step[]; fresh: Step[] } {
  if (over) return { reviews: [], fresh: [] };
  const reviews = words
    .filter((w) => w.info && w.startedAt && !seenToday(w, now))
    .flatMap((w) => {
      // One side per word per day: seeing the answer on one side would give away the other.
      const due = (['understand', 'say'] as const).filter((s) => isDue(w[s], now)).sort((a, b) => +new Date(w[a]!.due) - +new Date(w[b]!.due));
      return due[0] ? [{ s: step(w, due[0]), due: +new Date(w[due[0]]!.due) }] : [];
    })
    .sort((a, b) => a.due - b.due)
    .map((x) => x.s);
  const started = words.filter((w) => w.startedAt && sameDay(w.startedAt, now)).length;
  const fresh = words
    // A word from a text, given or marked today, waits until tomorrow, so the day's list does not grow while it is done.
    .filter((w) => w.info && !w.startedAt && !((w.fromApp || w.from) && sameDay(w.addedAt, now)))
    // The person's own words go first.
    .sort((a, b) => Number(!!a.fromApp) - Number(!!b.fromApp) || a.addedAt.localeCompare(b.addedAt))
    .slice(0, reviews.length > TOO_MANY ? 0 : Math.max(0, NEW_PER_DAY - started))
    .map((w): Step => ({ id: w.id, side: 'understand', kind: 'meet' }));
  return { reviews, fresh };
}

/** Flash cards at any time: the shakiest memories first. */
export function freeQueue(words: Word[], filter: Filter, now: Date): Step[] {
  const week = addDays(now, -6).getTime();
  return words
    .filter((w) => w.info && w.understand && (filter === 'mixed' || (filter === 'week' ? +new Date(w.startedAt!) >= week : w.forgot > 0)))
    .map((w) => {
      const sayReady = w.say && !sameDay(w.startedAt!, now);
      const u = recall(w.understand!, now);
      const s = sayReady ? recall(w.say!, now) : 2;
      return { w, side: (s < u ? 'say' : 'understand') as Side, odds: Math.min(u, s), u };
    })
    .sort((a, b) => (filter === 'hard' ? b.w.forgot - a.w.forgot : 0) || a.odds - b.odds || a.u - b.u)
    .map((x) => step(x.w, x.side));
}

export function applyGrade(w: Word, side: Side, grade: Grade, now: Date): Word {
  const card = w[side] ?? createEmptyCard(now);
  const forgot = w.forgot + (grade === 'no' ? 1 : 0);
  if (card.last_review && sameDay(card.last_review, now)) {
    // Remembering it again minutes later proves nothing. Forgetting it does.
    if (grade !== 'no' || card.scheduled_days <= 1) return { ...w, forgot };
  }
  const next: Word = { ...w, forgot, [side]: scheduler.next(card, now, RATING[grade]).card };
  if (!next.startedAt) {
    next.startedAt = now.toISOString();
    next.say = createEmptyCard(addDays(now, 1));
  }
  return next;
}

/** What comes next in a session after a step was answered. */
export function follow(rest: Step[], done: Step, grade: Grade | null): Step[] {
  if (done.kind === 'meet') return [...rest.slice(0, 4), { ...done, kind: 'read' }, ...rest.slice(4)];
  if (grade === 'no') return [...rest.slice(0, 3), { ...done, retry: true }, ...rest.slice(3)];
  return rest;
}

/** A different sentence each time, so the word is learned and not the sentence. */
export function sentenceFor(w: Word, side: Side, meeting = false): Sentence {
  const all = w.info!.sentences;
  return all[((w[side]?.reps ?? 0) + (side === 'say' ? 1 : 0) + (meeting ? 3 : 0)) % all.length];
}

const plain = (t: string) => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const noArticle = (t: string) => t.replace(/^(der|die|das) /, '');
export function checkSpelling(typed: string, right: string): Grade {
  const a = plain(typed);
  const b = plain(right);
  if (a && a === b) return 'yes';
  return a && noArticle(a) === noArticle(b) ? 'almost' : 'no';
}

export type Status = 'waiting' | 'seen' | 'understood' | 'used';
export const status = (w: Word): Status => (!w.startedAt ? 'waiting' : w.used ? 'used' : (w.understand?.scheduled_days ?? 0) >= 21 ? 'understood' : 'seen');
