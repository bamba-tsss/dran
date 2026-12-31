// Asks Claude to complete captured words: what it means, its article and plural, sentences to meet it in.
import { parse } from './claude.ts';
import { SPOKEN, talkAt } from './level.ts';
import type { Info, Word } from './memory.ts';

const obj = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const str = { type: 'string' };
const list = (items: unknown) => ({ type: 'array', items });

export const WORDS_SCHEMA = obj({
  words: list(obj({ id: str, found: { type: 'boolean' }, word: str, plural: str, german: str, translation: str, sentences: list(obj({ text: str, hit: str })) })),
});

export const wordsSystem = (step: number, mother: string, about: string[] = []) => `You prepare flash cards for somebody learning German whose first language is ${mother}. Their level is: ${talkAt(step)} They jot down German words and phrases they hear in daily life, often spelled by ear, sometimes with a note on where they heard them. If an entry has a sentence, the word was marked in it while reading: it is spelled correctly, use the meaning it has there, include the separated part if it belongs to a separable verb, and the note is the title of the text. Work out which word they most likely heard and complete it.

For each entry, return its id and:
- found: false if you cannot tell which German word or phrase was meant. Then leave the texts empty and the sentences list empty.
- word: the correct dictionary form. Nouns with their article ("der Termin"). Verbs in the infinitive, with "sich" if reflexive. Keep a phrase as a phrase.
- plural: for nouns, the plural with article ("die Termine"). Otherwise empty.
- german: what it means, in one short sentence of very simple German, without using the word itself.
- translation: the natural translation of that meaning into ${mother}, in a few words.
- sentences: 4 different sentences a native speaker would really say, in different everyday situations, 5 to 14 words each. Apart from the word itself, use only words that are easy on this level. Make the meaning guessable from the situation. If a place was noted, set the first sentence there.${about.length ? ` Where it comes naturally, let one of the four come from a life like theirs: ${JSON.stringify(about)}.` : ''} "hit" is the part of the sentence that is the word, copied exactly as it appears there; for separable verbs, copy the conjugated part.

The sentences are spoken German. ${SPOKEN} If the word itself belongs to written German, let the sentence show where one meets it.

If a word has several meanings, use the one that fits the note, otherwise the most common. Never mention grammar.`;

export const wordsRequest = (words: Word[]) => JSON.stringify(words.map((w) => ({ id: w.id, heard: w.typed, note: w.place, ...(w.from ? { sentence: w.from } : {}) })));

/** Keeps only answers that are usable as cards. Ids missing from the result were not answered. */
export function readWords(text: string): Map<string, Info | null> {
  const out = new Map<string, Info | null>();
  const { words } = parse<{ words: (Omit<Info, 'portuguese'> & { id: string; found: boolean; translation: string })[] }>(text);
  for (const w of words) {
    if (!w.found) { out.set(w.id, null); continue; }
    const sentences = w.sentences.filter((s) => s.hit && s.text.includes(s.hit));
    if (w.word.trim() && w.german.trim() && w.translation.trim() && sentences.length) {
      out.set(w.id, { word: w.word.trim(), plural: w.plural.trim(), german: w.german.trim(), portuguese: w.translation.trim(), sentences });
    }
  }
  return out;
}
