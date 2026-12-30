// What the app asks Claude for: topics, the texts of a week, a word in a text, a talk, and how to say it naturally.
import { ClaudeError, parse, say } from './claude.ts';
import type { Pack, Pair, Question, Task, Text } from './plan.ts';

const obj = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const str = { type: 'string' };
const list = (items: unknown) => ({ type: 'array', items });

const WHO = 'The reader is an adult living in Germany, from Brazil, whose German has been stuck at B1 for years: understands a fair amount, lacks vocabulary and fluency, and finds textbook material boring.';
const CAST = `The regular characters are four friends in one apartment building. Mila: impulsive, always on her way somewhere. Jonas: thoughtful, worries, loves books. Ama: outspoken, good at organising other people. Kim: curious, dry humor, tries everything out. And a dachshund they all look after, called only "der Dackel".`;

export const TOPICS_SCHEMA = obj({ topics: list(str) });
export const TOPICS_SYSTEM = `${WHO} Suggest exactly 3 topics for one week of German, as short German titles of 2 to 6 words. Make them concrete, adult and a little surprising: something people argue or laugh about in daily life. The three must be clearly different from each other and from earlier topics. No tourism, no "at the restaurant", no grammar.`;
export const topicsRequest = (before: string[], boring: string[]) => JSON.stringify({ earlier: before.slice(-12), found_boring: boring.slice(-12) });
export function readTopics(text: string): string[] {
  const all = parse<{ topics: string[] }>(text).topics.map((x) => x.trim()).filter(Boolean).slice(0, 3);
  if (!all.length) throw new ClaudeError(say('Nenhum assunto veio. Tente de novo.', 'Es kam kein Thema an. Versuch es noch einmal.'));
  return all;
}

export const PACK_SCHEMA = obj({
  texts: list(obj({ title: str, lines: list(obj({ who: str, text: str })), questions: list(obj({ ask: str, options: list(str), right: { type: 'integer' } })), words: list(str) })),
  talk: str, message: str, debate: str, opinion: str, so_far: str,
});
export const PACK_SYSTEM = `You write one week of German for a language app. ${WHO}
${CAST}

Write five German texts about the week's topic, 200 to 260 words each:
1. to 3. One story in three parts with the regular characters. Something goes wrong, someone wants something, and parts 1 and 2 end at a point where the reader wants to know more. Mostly scenes and dialogue, humor without a moral.
4. A magazine article that looks at the same topic from another side, with one surprising but true and widely known observation. Invent no statistics, studies or quotes.
5. An interview or argument between two of the characters about the topic, livelier and faster than the rest.

Language: natural, modern German as people speak and write it. The reader should know about 95 percent of the words. Repeat useful new words in different situations across the five texts. Weave in the words from "own_words" where they fit naturally. Never explain grammar and never sound like a textbook.

For each text:
- lines: the text in order, as short paragraphs. "who" is the speaker for an interview line, otherwise "". Never write the speaker's name into the text of an interview line. No markup.
- questions: 3 questions in simple German about what happens or why, with 3 short options each. "right" is the index of the correct one, starting at 0. They must not be answerable without the text.
- words: 5 useful words or phrases from this text that a B1 learner probably lacks and will meet again in daily life, in dictionary form, nouns with article.

Also:
- talk: how a friendly acquaintance opens a talk with the reader about the topic, in 1 or 2 sentences ending in a personal question.
- message: a task in 1 or 2 simple sentences: write a message to one of the characters about what happened in part 2.
- debate: a provocative opinion on the topic, in 1 or 2 sentences ending in a question.
- opinion: a question about the topic to which the reader writes an opinion.
- so_far: 1 or 2 sentences in German on how the story ended, for the next week.
All of these are in German and speak to the reader with "du".`;
export const packRequest = (topic: string, own: string[], soFar: string) => JSON.stringify({ topic, own_words: own, last_week: soFar });

/** Turns the options, because the right one is often written first. */
const turned = (q: Question, by: number): Question => {
  const n = q.options.length;
  return { ...q, options: q.options.map((_, i) => q.options[(i + by) % n]), right: (q.right - by + n * 4) % n };
};
export function readPack(text: string, topic: string, week: number): Pack {
  const p = parse<{ texts: Text[]; talk: string; message: string; debate: string; opinion: string; so_far: string }>(text);
  const texts = p.texts.map((x, i): Text => ({
    title: x.title.trim(), words: x.words.map((w) => w.trim()).filter(Boolean).slice(0, 5),
    lines: x.lines.map((l) => ({ who: l.who.trim(), text: l.text.trim() })).filter((l) => l.text),
    questions: x.questions.filter((q) => q.options.length > 1 && q.options[q.right] !== undefined).slice(0, 3).map((q, j) => turned(q, (i + j) % 3)),
  })).filter((x) => x.lines.length && x.questions.length);
  if (texts.length !== 5 || ![p.talk, p.message, p.debate, p.opinion].every((x) => x.trim())) throw new ClaudeError(say('Os textos da semana vieram incompletos. Tente de novo.', 'Die Texte kamen unvollständig an. Versuch es noch einmal.'));
  return { week, topic, texts, talk: p.talk, message: p.message, debate: p.debate, opinion: p.opinion, soFar: p.so_far, done: [], half: false };
}

export const LOOKUP_SCHEMA = obj({ word: str, german: str, portuguese: str });
export const LOOKUP_SYSTEM = 'A Brazilian at B1 taps a word in a German sentence. Return: word, its dictionary form (nouns with article, separable verbs complete, a fixed phrase as a phrase); german, what it means in exactly this sentence, in one short sentence of very simple German without using the word itself; portuguese, the Brazilian Portuguese translation that fits here, in a few words. Never mention grammar.';
export type Meaning = { word: string; german: string; portuguese: string };

export const talkSystem = (task: Task, topic: string, texts: Text[]) => `You are talking with an adult whose German is at B1, by voice, about this week's topic: "${topic}". They have read these texts:
${texts.map((x) => `${x.title}: ${x.lines.map((l) => l.text).join(' ')}`).join('\n').slice(0, 9000)}

${task === 'debate' ? 'You hold the opinion you opened with and disagree in a friendly but stubborn way. Take up their arguments, answer them, and give in only to a good one.' : 'You are a curious acquaintance. Take up what they say, tell a little about yourself as a made-up person when it fits, and stay with their life and opinion.'}

Answer in natural spoken German at B1, in 1 to 3 short sentences, ending with one question that cannot be answered with yes or no. No lists, emojis or stage directions: your text is read aloud. Never correct them, never praise their German and never talk about the language. If they use a Portuguese or English word, use the German word naturally in your answer. Their words come from speech recognition, so guess kindly when something looks odd.`;

export const BETTER_SCHEMA = obj({ pairs: list(obj({ said: str, natural: str })), reply: str });
export const BETTER_SYSTEM = `An adult Brazilian at B1 spoke or wrote German. Show how a native speaker would say the same thing.
- pairs: at most 3, the ones that would help this person most in daily life. "said" is their sentence or part of it, copied exactly. "natural" is how a native speaker would naturally say it in the same situation, equally simple and not more elegant. Choose only what is wrong or clearly unnatural. If everything is fine, return an empty list.
- reply: for a message or an opinion, a short natural answer to its content in German, 1 or 2 sentences, from the person it was written to. For speech, leave it empty.
Speech comes from speech recognition, without punctuation: ignore missing punctuation, repeated words and anything that looks like a recognition error. Never explain, never name a rule, never praise or grade.`;
export function readBetter(text: string, source: string): { pairs: Pair[]; reply: string } {
  const flat = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const all = flat(source);
  const { pairs, reply } = parse<{ pairs: Pair[]; reply: string }>(text);
  // Only what the person really said, and only when something changes.
  return { pairs: pairs.filter((p) => flat(p.said) && all.includes(flat(p.said)) && flat(p.said) !== flat(p.natural)).slice(0, 3), reply: reply.trim() };
}
