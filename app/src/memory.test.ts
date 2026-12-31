import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readWords } from './complete.ts';
import { applyGrade, checkSpelling, follow, freeQueue, sentenceFor, status, todayQueue, type Step, type Word } from './memory.ts';

const at = (d: number, h = 10) => new Date(2027, 0, d, h);
const word = (id: string, over: Partial<Word> = {}): Word => ({
  id, typed: id, place: '', addedAt: at(1).toISOString() + id, forgot: 0,
  info: { word: `der ${id}`, plural: '', german: 'g', portuguese: 'p', sentences: [{ text: 'a x', hit: 'x' }, { text: 'b x', hit: 'x' }] }, ...over,
});
const saved = (w: Word): Word => JSON.parse(JSON.stringify(w)); // as it comes back from the phone

test('at most 8 new words a day, oldest first; words without meaning wait', () => {
  const words = [word('z', { info: null }), ...'abcdefghij'.split('').map((x) => word(x))];
  assert.deepEqual(todayQueue(words, at(4)).fresh.map((s) => s.id).join(''), 'abcdefgh');
  words[1] = applyGrade(words[1], 'understand', 'yes', at(4));
  assert.equal(todayQueue(words, at(4, 20)).fresh.length, 7);
  assert.equal(todayQueue(words, at(5)).fresh.length, 8);
});
test('forgotten today comes back tomorrow, one side a day', () => {
  const w = saved(applyGrade(word('a'), 'understand', 'no', at(4, 23)));
  assert.equal(todayQueue([w], at(4, 23)).reviews.length, 0);
  const next = todayQueue([w], at(5, 7)).reviews;
  assert.equal(next.length, 1);
  const after = saved(applyGrade(w, next[0].side, 'yes', at(5, 7)));
  assert.equal(todayQueue([after], at(5, 9)).reviews.length, 0);
  assert.equal(todayQueue([after], at(6)).reviews[0].side, next[0].side === 'say' ? 'understand' : 'say');
});
test('almost comes back before remembered', () => {
  const due = (g: 'almost' | 'yes') => +new Date(applyGrade(word('a'), 'understand', g, at(4)).understand!.due);
  assert.ok(due('almost') < due('yes'));
});
test('repeating a card the same day does not inflate memory, forgetting counts', () => {
  const w = applyGrade(word('a'), 'understand', 'yes', at(4));
  assert.deepEqual(applyGrade(w, 'understand', 'yes', at(4, 12)), w);
  const f = applyGrade(w, 'understand', 'no', at(4, 12));
  assert.equal(f.forgot, 1);
  assert.ok(+new Date(f.understand!.due) < +new Date(w.understand!.due));
});
test('understood only after a 21-day interval', () => {
  let w = word('a');
  assert.equal(status(w), 'waiting');
  w = applyGrade(w, 'understand', 'yes', at(4));
  assert.equal(status(w), 'seen');
  for (let i = 0; i < 6; i++) w = saved(applyGrade(w, 'understand', 'yes', new Date(w.understand!.due)));
  assert.equal(status(w), 'understood');
});
test('flash cards: forgotten words first in hard, unstarted words left out', () => {
  const a = applyGrade(word('a'), 'understand', 'yes', at(4));
  const b = applyGrade(word('b'), 'understand', 'no', at(4));
  assert.deepEqual(freeQueue([a, b, word('c')], 'hard', at(6)).map((s) => s.id), ['b']);
  assert.equal(freeQueue([a, b, word('c')], 'mixed', at(6))[0].id, 'b');
  assert.equal(freeQueue([a], 'week', at(20)).length, 0);
});
test('a missed card returns in the same session, a new word is tested after it is shown', () => {
  const s = (id: string): Step => ({ id, side: 'understand', kind: 'read' });
  assert.deepEqual(follow([s('b')], s('a'), 'no').map((x) => [x.id, x.retry]), [['b', undefined], ['a', true]]);
  assert.equal(follow([], s('a'), 'yes').length, 0);
  assert.equal(follow([], { ...s('a'), kind: 'meet' }, null)[0].kind, 'read');
});
test('the sentence changes between reviews', () => {
  const w = word('a');
  assert.notEqual(sentenceFor(w, 'understand').text, sentenceFor(applyGrade(w, 'understand', 'yes', at(4)), 'understand').text);
});
test('spelling: umlauts and capitals forgiven, article matters', () => {
  assert.equal(checkSpelling('die Tuer', 'die Tür'), 'yes');
  assert.equal(checkSpelling('der tür', 'die Tür'), 'almost');
  assert.equal(checkSpelling('Tür', 'die Tür'), 'almost');
  assert.equal(checkSpelling('', 'die Tür'), 'no');
});
test('answers from Claude: unusable sentences and words are dropped', () => {
  const w = { found: true, word: 'der Termin', plural: '', german: 'g', translation: 'p' };
  const r = readWords(JSON.stringify({ words: [
    { id: '1', ...w, sentences: [{ text: 'Ich habe einen Termin.', hit: 'Termin' }, { text: 'Nein.', hit: 'Termin' }] },
    { id: '2', ...w, sentences: [] }, { id: '3', ...w, found: false, sentences: [] }] }));
  assert.equal(r.get('1')?.sentences.length, 1);
  assert.equal(r.has('2'), false);
  assert.equal(r.get('3'), null);
});
