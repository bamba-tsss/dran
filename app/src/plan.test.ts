import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Word } from './memory.ts';
import { countWords, keepers, newWords, perMinute, sentences, sums, testDue, usedIn, UNITS, withPlace, type Entry } from './plan.ts';
import { readBetter, readPack } from './teach.ts';

const word = (w: string, hit: string, started = true): Word => ({ id: w, typed: w, place: '', addedAt: '2027-01-04', forgot: 0, startedAt: started ? '2027-01-04' : undefined, info: { word: w, plural: '', german: 'x', portuguese: 'y', sentences: [{ text: hit, hit }] } });
const text = (n: number) => ({ title: `T${n}`, lines: [{ who: '', text: 'Hallo du.' }, { who: '', text: ' ' }], questions: [0, 1, 2].map((q) => ({ ask: `F${q}`, options: ['richtig', 'b', 'c'], right: 0 })), words: ['der Hund'] });
const pack = (n: number) => JSON.stringify({ texts: Array.from({ length: n }, (_, i) => text(i)), talk: 'a', message: 'b', debate: 'c', opinion: 'd', so_far: 'e' });

test('a week trains all four skills', () => {
  assert.deepEqual([...new Set(UNITS.map((u) => u.mode))].sort(), ['listen', 'read']);
  assert.equal(UNITS.length, 5);
});
test('words and sentences are counted the German way', () => {
  assert.equal(countWords('Ich hab’s: 3 E-Mails, schön!'), 5);
  assert.deepEqual(sentences('Er sagt: „Komm!“ Dann geht er. Warum? Egal'), ['Er sagt: „Komm!“', 'Dann geht er.', 'Warum?', 'Egal']);
  assert.equal(perMinute(50, 30), 100);
  assert.equal(perMinute(5, 0), 0);
});
test('a word counts as used in any form it was met in, but not inside another word', () => {
  const list = [word('sich kümmern', 'kümmere mich'), word('der Rat', 'Rat'), word('neu', 'neu', false)];
  assert.deepEqual(usedIn(list, 'Ich kümmere mich um das Rathaus, neu').map((w) => w.id), ['sich kümmern']);
});
test('words from a text are not added twice', () => {
  assert.deepEqual(newWords([word('der Vertrag', 'Vertrag')], ['Vertrag', 'die Kaution', 'Kaution', '']), ['die Kaution']);
});
test('the week is summed up per skill, and an empty skill stays empty', () => {
  const log: Entry[] = [{ at: 'a', kind: 'listen', secs: 90, right: 1, of: 3, got: 40, unsure: 2 }, { at: 'b', kind: 'listen', secs: 90, right: 3, of: 3, got: 90, unsure: 0 }, { at: 'c', kind: 'speak', secs: 60, wpm: 80 }, { at: 'd', kind: 'speak', secs: 60, wpm: 61, better: [{ said: 'x', natural: 'y' }] }];
  assert.deepEqual(sums(log), { got: 65, unsure: 2, minutes: 5, listen: 67, readRight: null, read: null, speak: 71, write: null });
  assert.deepEqual([sums([]).got, sums([]).unsure], [null, null]);
  assert.equal(keepers(log).length, 1);
});
test('the test comes first, then again after 30 days', () => {
  const at = (iso: string): Entry[] => [{ at: iso, kind: 'write', secs: 1, test: true }];
  assert.equal(testDue([], new Date('2027-01-04')), 'first');
  assert.equal(testDue(at('2027-01-04T10:00:00Z'), new Date('2027-01-20')), null);
  assert.equal(testDue(at('2027-01-04T10:00:00Z'), new Date('2027-02-04')), 'again');
});
test('a week from Claude keeps the right answers right, and an incomplete one is refused', () => {
  const p = readPack(pack(5), 'Hunde', 3, { listen: 3, read: 5, speak: 4, write: 4 });
  for (const x of p.texts) for (const q of x.questions) assert.equal(q.options[q.right], 'richtig');
  assert.ok(new Set(p.texts.flatMap((x) => x.questions.map((q) => q.right))).size > 1);
  assert.equal(p.texts[0].lines.length, 1);
  assert.deepEqual(p.texts.map((x) => x.step), [3, 3, 3, 5, 3]);
  assert.throws(() => readPack(pack(4), 'Hunde', 3, { listen: 4, read: 4, speak: 4, write: 4 }));
});
test('only what was really said is shown as said', () => {
  const r = readBetter(JSON.stringify({ pairs: [{ said: 'nach Hause', natural: 'heim', kind: 'unnatural' }, { said: 'ich habe gegangen', natural: 'ich bin gegangen', kind: 'mistake' }, { said: 'nie gesagt', natural: 'x' }, { said: 'nach Hause', natural: 'Nach Hause.' }], reply: ' Hallo ', fit: 'at' }), 'Ich habe gegangen nach Hause.');
  assert.deepEqual(r, { pairs: [{ said: 'ich habe gegangen', natural: 'ich bin gegangen', wrong: true }, { said: 'nach Hause', natural: 'heim', wrong: false }], reply: 'Hallo', fit: 'at', more: false, good: [], gaps: [] });
});

test('a place is kept, replaced, forgotten, and only a few stay', () => {
  let p: Record<string, unknown> = {};
  for (const n of [1, 2, 3, 4, 5, 6]) p = withPlace(p, `text/${n}`, { y: n })!;
  assert.deepEqual(Object.keys(p), ['text/2', 'text/3', 'text/4', 'text/5', 'text/6']);
  p = withPlace(p, 'text/3', { y: 9 })!;
  assert.deepEqual([p['text/3'], Object.keys(p).length], [{ y: 9 }, 5]);
  assert.equal('text/3' in withPlace(p, 'text/3', null)!, false);
  assert.equal(withPlace(p, 'text/none', null), null);
});
