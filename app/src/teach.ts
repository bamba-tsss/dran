// What the app asks Claude for: topics, the texts of a week, a word in a text, a talk, and how to say it naturally.
import { ClaudeError, parse, say } from './claude.ts';
import { allTalks, talkAt, textAt, type Fit, type Levels } from './level.ts';
import { UNITS, type Pack, type Pair, type Question, type Task, type Text } from './plan.ts';

const obj = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const str = { type: 'string' };
const list = (items: unknown) => ({ type: 'array', items });

const WHO = 'The reader is an adult who has been learning German for years, understands a fair amount, lacks vocabulary and fluency, and finds textbook material boring.';
const CAST = `The regular characters are four friends in one apartment building. Mila: impulsive, always on her way somewhere. Jonas: thoughtful, worries, loves books. Ama: outspoken, good at organising other people. Kim: curious, dry humor, tries everything out. And a dachshund they all look after, called only "der Dackel".`;

export const TOPICS_SCHEMA = obj({ topics: list(str) });
export const TOPICS_SYSTEM = `${WHO} Suggest exactly 3 topics for one week of German, as short German titles of 2 to 6 words. Make them concrete, adult and a little surprising: something people argue or laugh about in daily life in Germany. The three must be clearly different from each other and from earlier topics. No tourism, no "at the restaurant", no grammar.`;
export const topicsRequest = (before: string[], boring: string[]) => JSON.stringify({ earlier: before.slice(-12), found_boring: boring.slice(-12) });
export function readTopics(text: string): string[] {
  const all = parse<{ topics: string[] }>(text).topics.map((x) => x.trim()).filter(Boolean).slice(0, 3);
  if (!all.length) throw new ClaudeError(say('Nenhum assunto veio. Tente de novo.', 'Es kam kein Thema an. Versuch es noch einmal.'));
  return all;
}

const TEXT = { title: str, lines: list(obj({ who: str, text: str })), questions: list(obj({ ask: str, options: list(str), right: { type: 'integer' } })), words: list(str) };
export const PACK_SCHEMA = obj({
  texts: list(obj(TEXT)),
  talk: str, message: str, debate: str, opinion: str, so_far: str,
});
export const PACK_SYSTEM = `You write one week of German for a language app. ${WHO}
${CAST}

Write five German texts about the week's topic. "levels" says for each of the five how long and how hard it must be. Aim for the middle of the length given and keep to it, also when it differs from text to text: the reader should be stretched a little and never lost.
1. to 3. One story in three parts with the regular characters. Something goes wrong, someone wants something, and parts 1 and 2 end at a point where the reader wants to know more. Mostly scenes and dialogue, humor without a moral.
4. A magazine article that looks at the same topic from another side, with one surprising but true and widely known observation. Invent no statistics, studies or quotes.
5. An interview or argument between two of the characters about the topic, livelier and faster than the rest.

Language: natural, modern German as people speak and write it. On the level given, the reader should know about 95 percent of the words. Repeat useful new words in different situations across the five texts. Weave in the words from "own_words" where they fit naturally. "my_mistakes" are things the reader recently got wrong: let the right way of saying them come up naturally a few times, without pointing it out. Never explain grammar and never sound like a textbook.

For each text:
- lines: the text in order, as short paragraphs. "who" is the speaker for an interview line, otherwise "". Never write the speaker's name into the text of an interview line. No markup.
- questions: 3 questions, in German no harder than the text, about what happens or why, with 3 short options each. "right" is the index of the correct one, starting at 0. They must not be answerable without the text.
- words: 5 useful words or phrases from this text that a reader on this level probably lacks and will meet again in daily life, in dictionary form, nouns with article.

Also:
- talk: how a friendly acquaintance opens a talk with the reader about the topic, in 1 or 2 sentences ending in a personal question.
- message: a task in 1 or 2 simple sentences: write a message to one of the characters about what happened in part 2.
- debate: a provocative opinion on the topic, in 1 or 2 sentences ending in a question.
- opinion: a question about the topic to which the reader writes an opinion.
- so_far: 1 or 2 sentences in German on how the story ended, for the next week.
Write talk and debate for the level in "speaking", message and opinion for the level in "writing". All of these are in German and speak to the reader with "du".`;
export const packRequest = (topic: string, own: string[], soFar: string, at: Levels, wrong: { said: string; right: string }[]) => JSON.stringify({ topic, own_words: own, last_week: soFar, levels: UNITS.map((u) => textAt(at[u.mode])), speaking: talkAt(at.speak), writing: talkAt(at.write), my_mistakes: wrong });

/** Turns the options, because the right one is often written first. */
const turned = (q: Question, by: number): Question => {
  const n = q.options.length;
  return { ...q, options: q.options.map((_, i) => q.options[(i + by) % n]), right: (q.right - by + n * 4) % n };
};
const readText = (x: Text, i: number, step: number): Text => ({
  title: x.title.trim(), words: x.words.map((w) => w.trim()).filter(Boolean).slice(0, 5), step,
  lines: x.lines.map((l) => ({ who: l.who.trim(), text: l.text.trim() })).filter((l) => l.text),
  questions: x.questions.filter((q) => q.options.length > 1 && q.options[q.right] !== undefined).slice(0, 3).map((q, j) => turned(q, (i + j) % 3)),
});
export function readPack(text: string, topic: string, week: number, at: Levels): Pack {
  const p = parse<{ texts: Text[]; talk: string; message: string; debate: string; opinion: string; so_far: string }>(text);
  const texts = p.texts.map((x, i) => readText(x, i, UNITS[i] ? at[UNITS[i].mode] : 0)).filter((x) => x.lines.length && x.questions.length);
  if (texts.length !== 5 || ![p.talk, p.message, p.debate, p.opinion].every((x) => x.trim())) throw new ClaudeError(say('Os textos da semana vieram incompletos. Tente de novo.', 'Die Texte kamen unvollständig an. Versuch es noch einmal.'));
  return { week, topic, texts, talk: p.talk, message: p.message, debate: p.debate, opinion: p.opinion, soFar: p.so_far, done: [], half: false };
}

export const REWRITE_SCHEMA = obj(TEXT);
/** The same text on another step: easier or harder. */
export const REWRITE_SYSTEM = `You rewrite one German text of a language app for another level. ${WHO}
Tell the same thing: the same characters, events, order and facts, because other texts build on it. Change only the language and the amount of detail, so that length, sentences and words match "level". For an easier level, say difficult things in simpler words instead of leaving out what matters for the story. For a harder level, add detail, color and comment, but no new events or facts. Aim for the middle of the length given. Natural, modern German, never like a textbook, no grammar.
- title: exactly the title given.
- lines: the text in order, as short paragraphs. "who" is the speaker if the original names one, otherwise "". No markup.
- questions: 3 new questions, in German no harder than the text, about what happens or why, with 3 short options each. "right" is the index of the correct one, starting at 0.
- words: 5 useful words or phrases from your version that a reader on this level probably lacks, in dictionary form, nouns with article.`;
export const rewriteRequest = (x: Text, step: number) => JSON.stringify({ level: textAt(step), title: x.title, lines: x.lines });
export function readRewrite(text: string, old: Text, step: number): Text {
  const x = readText(parse<Text>(text), step, step);
  if (!x.lines.length || !x.questions.length) throw new ClaudeError(say('O texto veio incompleto. Tente de novo.', 'Der Text kam unvollständig an. Versuch es noch einmal.'));
  return { ...x, title: old.title };
}

/** Finds the step in what somebody said or wrote in a test. */
export const STEP_SCHEMA = obj({ step: { type: 'integer', enum: [1, 2, 3, 4, 5, 6, 7] } });
export const STEP_SYSTEM = `Somebody learning German spoke or wrote for a few minutes without help. Decide which step describes this German best:
${allTalks}
Look at what the person manages to express and how, not at single mistakes. Speech comes from speech recognition, without punctuation: ignore that and anything that looks like a recognition error. If you hesitate between two steps, take the lower one.`;

export const LOOKUP_SCHEMA = obj({ word: str, german: str, portuguese: str });
export const lookupSystem = (step: number) => `Somebody learning German, whose first language is Brazilian Portuguese, taps a word in a German sentence. Return: word, its dictionary form (nouns with article, separable verbs complete, a fixed phrase as a phrase); german, what it means in exactly this sentence, in one short sentence without using the word itself; portuguese, the Brazilian Portuguese translation that fits here, in a few words. Never mention grammar. The German explanation must be easier than this level: ${talkAt(step)}`;
export type Meaning = { word: string; german: string; portuguese: string };

export const talkSystem = (task: Task, topic: string, texts: Text[], step: number, wrong: { said: string; right: string }[]) => `You are talking with an adult who is learning German, by voice, about this week's topic: "${topic}". They have read these texts:
${texts.map((x) => `${x.title}: ${x.lines.map((l) => l.text).join(' ')}`).join('\n').slice(0, 9000)}

${task === 'debate' ? 'You hold the opinion you opened with and disagree in a friendly but stubborn way. Take up their arguments, answer them, and give in only to a good one.' : 'You are a curious acquaintance. Take up what they say, tell a little about yourself as a made-up person when it fits, and stay with their life and opinion.'}

Their level is: ${talkAt(step)}
Answer in natural spoken German that fits this level, in 1 to 3 short sentences, ending with one question that cannot be answered with yes or no. No lists, emojis or stage directions: your text is read aloud. Follow them from answer to answer: if an answer is very short, off the point or says that they did not understand, say the same thing in shorter sentences and easier words and ask something easier. If they answer easily and in detail, go a little beyond the level. ${wrong.length ? `They recently got these wrong, so use the right version yourself when it fits and ask things that need it: ${JSON.stringify(wrong)}. ` : ''}Never correct them, never praise their German and never talk about the language. If they use a Portuguese or English word, use the German word naturally in your answer. Their words come from speech recognition, so guess kindly when something looks odd.`;

export const BETTER_SCHEMA = obj({ pairs: list(obj({ said: str, natural: str, kind: { type: 'string', enum: ['mistake', 'unnatural'] } })), more: { type: 'boolean' }, fit: { type: 'string', enum: ['below', 'at', 'above'] }, reply: str });
export const betterSystem = (step: number, wrong: { said: string; right: string }[]) => `Somebody learning German, whose first language is Brazilian Portuguese, spoke or wrote German. Show what was wrong, and how a native speaker would say it.
Their level is: ${talkAt(step)}
- pairs: at most 4. Real mistakes come first, the ones that disturb most in daily life. Only if there is room left, add sentences that are correct but that nobody would say like that.${wrong.length ? ` Mistakes they made before matter most: ${JSON.stringify(wrong)}.` : ''} "said" is the sentence, or the part of it needed to understand the mistake, copied exactly. Two mistakes in different sentences are two pairs. "kind" is "mistake" if it is wrong German: a wrong form, word, word order, a missing word a word that means something else, something carried over word for word from Portuguese, or a correct sentence that says something other than what they clearly meant. It is "unnatural" only if the sentence is correct as it stands. Never call a mistake unnatural to be polite. "natural" is the correct version, for a mistake with as few changes as possible, so that the person sees exactly what was wrong; for an unnatural sentence, what a native speaker would say, equally simple. If everything is fine, return an empty list.
- more: true if there are other real mistakes that did not fit into the list.
- fit: how this German compares with their level: "below", "at" or "above". Look at what they manage to express, but mistakes in most sentences on things that are basic for this level mean "below".
- reply: for a message or an opinion, a short natural answer to its content in German, 1 or 2 sentences, from the person it was written to. For speech, leave it empty.
Speech comes from speech recognition, without punctuation: ignore missing punctuation, repeated words and anything that looks like a recognition error. Never explain, never name a rule, never praise.`;
export function readBetter(text: string, source: string): { pairs: Pair[]; reply: string; fit: Fit; more: boolean } {
  const flat = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const all = flat(source);
  const { pairs, reply, fit, more } = parse<{ more?: boolean; pairs: { said: string; natural: string; kind: string }[]; reply: string; fit: Fit }>(text);
  // Only what the person really said, and only when something changes.
  const real = pairs.filter((p) => flat(p.said) && all.includes(flat(p.said)) && flat(p.said) !== flat(p.natural)).map((p) => ({ said: p.said, natural: p.natural, wrong: p.kind === 'mistake' }));
  return { pairs: [...real.filter((p) => p.wrong), ...real.filter((p) => !p.wrong)].slice(0, 4), reply: reply.trim(), fit, more: !!more };
}
