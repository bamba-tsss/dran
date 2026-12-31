import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levels, paceAt, points, roundsAt, TOP, wordsAt } from './level.ts';
import { stepAfter } from './startTest.ts';
import { differ, type Entry } from './plan.ts';

const e = (day: string, more: Partial<Entry>): Entry => ({ at: `2027-${day}T10:00:00.000Z`, kind: 'listen', secs: 60, ...more });

test('everybody starts in the middle, and one bad day changes nothing', () => {
  assert.deepEqual(levels([]), { listen: 4, read: 4, speak: 4, write: 4 });
  assert.equal(levels([e('01-05', { right: 0, of: 3, feel: 'hard' })]).listen, 4);
});
test('two hard texts make the next ones easier, only for that skill and one step a week', () => {
  const hard = ['01-05', '01-06', '01-07', '01-08'].map((d) => e(d, { right: 1, of: 3, feel: 'hard' }));
  assert.deepEqual(levels(hard), { listen: 3, read: 4, speak: 4, write: 4 });
  assert.equal(levels([...hard, e('01-12', { feel: 'hard' }), e('01-13', { feel: 'hard' })]).listen, 2);
});
test('steady good results push up without any tap', () => {
  assert.equal(levels(['01-05', '01-06', '01-07'].map((d) => e(d, { right: 3, of: 3, help: 2 }))).listen, 5);
  assert.equal(levels(['01-05', '01-06', '01-07'].map((d) => e(d, { kind: 'speak', fit: 'above' }))).speak, 5);
});
test('a text called easy but not understood does not push up; a simplified one pulls down', () => {
  assert.equal(points(e('01-05', { right: 1, of: 3, feel: 'easy' })), 0);
  assert.equal(points(e('01-05', { right: 3, of: 3, easier: true, feel: 'easy' })), -2);
});
test('who says they understood little is believed, whatever the answers', () => {
  const all = { right: 3, of: 3 };
  assert.deepEqual([undefined, 90, 60, 50, 30].map((got) => points(e('01-05', { ...all, got }))), [1, 1, 1, 0, -1]);
  assert.equal(points(e('01-05', { ...all, got: 20, feel: 'easy' })), 0);
  assert.equal(points(e('01-05', { right: 2, of: 3, unsure: 1 })), 0);
});
test('the first test sets the step, a later one moves it by one, and the ends hold', () => {
  const first = e('01-01', { kind: 'write', test: true, step: 2 });
  assert.equal(levels([first]).write, 2);
  assert.equal(levels([first, e('02-01', { kind: 'write', test: true, step: 6 })]).write, 3);
  assert.equal(levels([e('01-01', { test: true, right: 1, of: 3 })]).listen, 3);
  assert.equal(levels([e('01-01', { kind: 'write', test: true })]).write, 4);
  let log = [e('01-01', { kind: 'write', test: true, step: 7 })];
  for (const d of ['01-05', '01-06', '01-12', '01-13']) log = [...log, e(d, { kind: 'write', feel: 'easy' })];
  assert.equal(levels(log).write, TOP);
});
test('every step has a speed, a length and three rounds', () => {
  for (let n = 1; n <= TOP; n++) assert.ok(paceAt(n) > 0 && wordsAt(n) > 0 && roundsAt(n).length === 3);
});
test('only the words that change are marked', () => {
  const d = differ('Ich habe gestern nach Hause gegangen', 'Ich bin gestern nach Hause gegangen.');
  assert.deepEqual([d.said, d.natural].map((x) => x.filter((w) => w.off).map((w) => w.text)), [['habe'], ['bin']]);
});
test('the second text of the first test is more exact than the first one', () => {
  const one = e('01-01', { test: true, right: 3, of: 3 });
  assert.equal(levels([one]).listen, 4);
  assert.equal(levels([one, e('01-02', { test: true, right: 2, of: 3, step: 6 })]).listen, 6);
  assert.deepEqual([3, 2, 1, 0].map((n) => stepAfter(true, n)), [7, 6, 5, 4]);
  assert.deepEqual([3, 2, 1, 0].map((n) => stepAfter(false, n)), [3, 2, 1, 1]);
});
