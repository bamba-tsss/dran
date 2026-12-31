// The phone listens for one language at a time. A word somebody says in another one arrives as German that makes no sense.
// So the recording is heard again in the languages they fall back on. Pure functions, no phone APIs.

/** What one more hearing of the same recording gave. */
export type Heard = { lang: string; text: string };
/** One thing somebody said, and how else it was heard. */
export type Said = { text: string; secs: number; also?: Heard[] };
/** A word that was missing: what was said instead, the German for it, and the whole thought in German. */
export type Gap = { word: string; german: string; sentence: string };
export type Ear = { name: string; locale: string };

const LOCALES: [RegExp, string][] = [
  [/engl|ingl|angl/i, 'en-US'], [/portugal|europe|europä/i, 'pt-PT'], [/portug/i, 'pt-BR'], [/span|españ|espan/i, 'es-ES'], [/franz|fran[cç]|french/i, 'fr-FR'],
  [/ital/i, 'it-IT'], [/pol[ns]|polish|polon/i, 'pl-PL'], [/t[üu]rk|turco/i, 'tr-TR'], [/russ|рус/i, 'ru-RU'], [/ukra|ucra|укра/i, 'uk-UA'],
  [/niederl|nederl|dutch|holand/i, 'nl-NL'], [/hindi/i, 'hi-IN'], [/japan|japon|日本/i, 'ja-JP'], [/korea|corea|한국/i, 'ko-KR'],
];
/** The first language, as far as it is known here, and English, which almost everybody falls back on. */
export function otherEars(mother: string): Ear[] {
  const locale = LOCALES.find(([x]) => x.test(mother))?.[1];
  return [...(locale && locale !== 'en-US' ? [{ name: mother, locale }] : []), { name: 'English', locale: 'en-US' }];
}
/** What Claude gets to correct a talk: the German, and next to it the other hearings where there are any. */
export function speechRequest(said: Said[], task?: string): string {
  const again = said.map((x) => ({ x, also: (x.also ?? []).filter((h) => h.text.trim()) })).filter(({ also }) => also.length);
  return JSON.stringify({
    kind: 'speech', ...(task ? { task } : {}), said: said.map((x) => x.text).join('\n'),
    ...(again.length ? { heard_again: again.map(({ x, also }) => ({ German: x.text, ...Object.fromEntries(also.map((h) => [h.lang, h.text])) })) } : {}),
  });
}
/** All the other hearings in one text, to check that a missing word was really heard. */
export function heardIn(request: string): string {
  const again = (JSON.parse(request) as { heard_again?: Record<string, string>[] }).heard_again ?? [];
  return again.flatMap(({ German: _, ...x }) => Object.values(x)).join('\n');
}
/** The latest missing words, each once. */
export const lacking = (log: { gaps?: Gap[] }[], most = 6) => [...new Set(log.flatMap((e) => e.gaps ?? []).reverse().map((g) => g.german))].slice(0, most);
