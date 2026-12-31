import assert from 'node:assert/strict';
import { test } from 'node:test';
import { current, longRequest, minutesOf, ownText, readLong, readOwn, round, shelf, stepOf, wordsFor, type Kept } from './library.ts';
import { levels } from './level.ts';
import { partsOf, type Entry } from './plan.ts';
import { freeStart } from './teach.ts';
import { transcript } from './me.ts';

const song = 'Mein kleines Lied\n\nIch gehe heute durch die Stadt,\r\nweil  niemand etwas gegen Regen hat.\nUnd alle Leute bleiben stehen';
const q = { ask: 'F', options: ['a', 'b', 'c'], right: 0 };

test('a pasted text stays word for word, line by line', () => {
  const x = ownText(song);
  assert.deepEqual(x.lines.map((l) => l.text), ['Mein kleines Lied', 'Ich gehe heute durch die Stadt,', 'weil niemand etwas gegen Regen hat.', 'Und alle Leute bleiben stehen']);
  assert.equal(x.title, 'Mein kleines Lied');
  assert.throws(() => ownText('https://example.org/artikel'), /Link/);
  assert.throws(() => ownText('Zu kurz.'));
  assert.throws(() => ownText('wort '.repeat(4000)));
});
test('Claude adds questions to a pasted text and changes nothing in it', () => {
  const x = ownText(song);
  const y = readOwn(JSON.stringify({ german: true, title: 'Regen', questions: [q, q, q], words: ['der Regen'] }), x)!;
  assert.deepEqual([y.lines, y.title, y.questions.length, y.words], [x.lines, 'Regen', 3, ['der Regen']]);
  assert.equal(readOwn(JSON.stringify({ german: false, title: '', questions: [], words: [] }), x), null);
});
test('a long text is as long as asked, at the speed of the person', () => {
  assert.equal(wordsFor(10, 5), 1400);
  assert.ok(wordsFor(10, 2) < wordsFor(10, 5));
  assert.equal(minutesOf({ title: '', questions: [], words: [], lines: [{ who: '', text: 'wort '.repeat(1400) }] }, 5), 10);
  assert.doesNotMatch(longRequest('', 5, 4, [], []), /200 to 260|topic/);
  assert.throws(() => readLong(JSON.stringify({ title: 'x', lines: [], questions: [q], words: [] }), 4));
});
test('the easier version comes first, the real one afterwards', () => {
  const k: Kept = { id: 'a', at: '1', from: 'own', text: { ...ownText(song) }, easy: { ...ownText(song), title: 'leicht' } };
  assert.equal(current(k).title, 'leicht');
  assert.equal(current({ ...k, done: '2' }).title, 'Mein kleines Lied');
  assert.deepEqual([stepOf(k, 4), stepOf(k, 7)], [6, 8]);
});
test('new texts lead the list, and the one not heard for longest leads the round', () => {
  const k = (id: string, more: object) => ({ id, at: id, from: 'long', text: ownText(song), ...more }) as Kept;
  const all = [k('1', { done: '2', heard: '9' }), k('2', { done: '3' }), k('3', {}), k('4', { done: '5' })];
  assert.deepEqual(shelf(all).map((x) => x.id), ['3', '4', '2', '1']);
  assert.deepEqual(round(all).map((x) => x.id), ['2', '4', '1']);
});
test('a hard text of their own never pulls the level down', () => {
  const e = (d: string): Entry => ({ at: `2027-01-${d}T10:00:00Z`, kind: 'read', secs: 60, right: 0, of: 3, help: 30, own: true });
  assert.equal(levels(['05', '06', '07', '08'].map(e)).read, 4);
});
test('two speakers get two voices, and a text to talk about is not taken for the words of the person', () => {
  assert.deepEqual(partsOf({ title: '', questions: [], words: [], lines: [{ who: 'Kim', text: 'Ja. Nein.' }, { who: 'Ama', text: 'Doch.' }] }).map((p) => p.second), [false, false, true]);
  const start = freeStart('Regen', 'Ich hasse Regen.');
  assert.match(start, /Ich hasse Regen/);
  assert.doesNotMatch(transcript([{ role: 'user', content: start }]), /hasse/);
});
