// How hard should the next exercise be? Worked out from the results alone, per skill. Pure functions, no phone APIs.
import type { Entry } from './plan.ts';
import { weekAt } from './week.ts';

export type Skill = 'listen' | 'read' | 'speak' | 'write';
export type Feel = 'easy' | 'right' | 'hard';
/** How the German a person produced compares with their step. */
export type Fit = 'below' | 'at' | 'above';
export type Levels = Record<Skill, number>;
export const SKILLS: Skill[] = ['listen', 'read', 'speak', 'write'];
/** Parts of the first test belong together for this long. */
export const TEST_AGE = 7 * 86400000;
export const TOP = 8;
/** The middle of B1, where everybody starts. */
export const START = 4;

/** The German of the whole app, unless somebody asks for written German. Books are full of another one, so it has to be said. */
export const SPOKEN = `Write German the way people in Germany really talk today, not the way books, newspapers or textbooks write it. This holds for stories and narration too: tell them as somebody tells a friend what happened.
- What happened is told in the Perfekt: "Ich hab sie gestern gesehen", "Dann ist er einfach gegangen", never "Ich sah sie", "Dann ging er". Only the verbs people really use in the Präteritum when they talk stay in it: war, hatte, the modal verbs (wollte, konnte, musste, sollte, durfte), es gab, and now and then wusste, dachte, fand, meinte, stand, saß, lag, or ging and kam in fixed phrases such as "es ging nicht". When it gets exciting, people switch to the present: "Ich mach die Tür auf, und da steht er." Do not write "hat gesagt" after every line of dialogue: often it is clear who speaks.
- Sentences are built as in speech: one thought after the other. No long nested sentences, no chains of nouns, no participles in front of a noun, no "jedoch", "sowie", "welcher", "dessen" or "da" for "weil". "Das Auto von meinem Bruder", not "das Auto meines Bruders". "Ich würde gehen", not "ich ginge".
- Small words such as doch, mal, halt, ja, eigentlich and schon stand where a native speaker would say them, and short forms such as "hab", "gibt's" or "was" for "etwas" are welcome. Do not overdo either. No dialect, no youth slang, no swearing.
The level says how rich and how fast the German is, never that it becomes bookish: a high level is a clever, quick, funny person talking.`;
/** Only when somebody asked for it: to read Kant one day, one has to meet it. */
export const WRITTEN = 'Written German, because the reader asked for it: the language of good books and newspapers, with the Präteritum for telling, the Genitiv, and sentences built for the eye. The level still says how hard it may be.';

/** What a text looks like on each step. */
const TEXTS = [
  'A2: 90 to 120 words. Sentences of 5 to 9 words with one idea each. Only the most common everyday words, no idioms.',
  'strong A2: 120 to 150 words. Short sentences, rarely more than 10 words. Common everyday words, new ones made clear by the situation.',
  'early B1: 150 to 190 words. Mostly short sentences, some joined with weil, dass or wenn. Everyday words, hardly any idioms.',
  'B1: 200 to 260 words. Natural everyday sentences of mixed length. Everyday words and a few common idioms.',
  'strong B1: 240 to 300 words. Longer sentences now and then, more exact words, common idioms, some things only hinted at.',
  'B2: 280 to 340 words. Varied sentences, exact and also abstract words, idioms, irony, opinions between the lines.',
  'strong B2: 320 to 380 words. The German of adults among themselves, quick and exact, with nothing simplified.',
  'C1: 360 to 420 words. Exact, idiomatic, playful German with rare words, longer sentences next to very short ones, and much that is meant but not said.',
];
/** What the person says and writes, and is spoken to with, on each step. */
const TALKS = [
  'A2: single short sentences about daily life with very common words.',
  'strong A2: short sentences in a row, simple reasons, common words.',
  'early B1: tells simple things in order and gives short reasons, with many pauses and gaps in vocabulary.',
  'B1: talks about experiences and opinions in connected everyday sentences, with mistakes that rarely disturb.',
  'strong B1: tells and argues in some detail, mixes short and longer sentences, uses more exact words.',
  'B2: argues fluently with examples and shades of meaning, few mistakes, common idioms.',
  'strong B2: speaks and writes spontaneously and exactly, also about abstract things.',
  'C1: speaks and writes with ease about almost anything, picks words for their exact shade, jokes, hints and changes tone.',
];
const within = (n: number) => Math.min(TOP, Math.max(1, Math.round(n)));
export const textAt = (step: number) => TEXTS[within(step) - 1];
/** The same without the length, for texts whose length is chosen. */
export const styleAt = (step: number) => textAt(step).replace(/ \d+ to \d+ words\./, '');
export const talkAt = (step: number) => TALKS[within(step) - 1];
export const allTalks = TALKS.map((x, i) => `${i + 1}. ${x}`).join('\n');
/** The speed of the voice, the words to write, the seconds of the three retellings. */
export const paceAt = (step: number) => [0.75, 0.82, 0.88, 0.95, 1, 1.06, 1.12, 1.18][within(step) - 1];
export const wordsAt = (step: number) => [20, 25, 32, 40, 50, 65, 80, 100][within(step) - 1];
export const roundsAt = (step: number) => (step < 3 ? [90, 75, 60] : step < 4 ? [120, 90, 60] : [180, 120, 60]);
/** Below the middle of B1 a few words of the text are shown while speaking and writing. */
export const needsWords = (step: number) => step < START;

/** One result: more than zero speaks for harder, less for easier. What the person felt counts most. */
export function points(e: Entry): number {
  if (e.easier) return -2;
  const share = e.of ? (e.right ?? 0) / e.of : null;
  const help = e.help ?? 0;
  // Right answers can be lucky: whoever says they understood little is believed.
  const got = e.got ?? 100;
  const good = got >= 60 && (share !== null ? share === 1 && help <= 5 : e.fit === 'above');
  const bad = got <= 30 || (share !== null ? share < 0.5 || help > 15 : e.fit === 'below');
  if (e.feel === 'hard') return -2;
  if (e.feel === 'easy') return bad ? 0 : 2;
  if (e.feel === 'right') return good ? 1 : 0;
  return good ? 1 : bad ? -1 : 0;
}

/** Three points move a skill by one step, and never more than one step in a week. One bad day changes nothing. */
export function levels(log: Entry[]): Levels {
  const out = {} as Levels;
  for (const skill of SKILLS) {
    let step = START;
    let sum = 0;
    let moved: number | null = null;
    let tested = 0;
    for (const e of log) {
      // A text from outside is as hard as it is. It says nothing about the step.
      if (e.kind !== skill || e.own) continue;
      if (e.test) {
        // The first test sets the step, also in two parts. A later one corrects it by one at most.
        const later = !!tested && +new Date(e.at) - tested > TEST_AGE;
        const found = e.step ?? (e.of && !later ? ((e.right ?? 0) / e.of < 0.5 ? START - 1 : START) : undefined);
        if (found === undefined) continue;
        step = within(later ? step + Math.sign(found - step) : found);
        tested ||= +new Date(e.at);
        sum = 0;
        continue;
      }
      const week = weekAt(e.at);
      if (week === moved) continue;
      sum += points(e);
      if (Math.abs(sum) < 3) continue;
      step = within(step + Math.sign(sum));
      sum = 0;
      moved = week;
    }
    out[skill] = step;
  }
  return out;
}
