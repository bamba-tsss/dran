import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBetter } from './teach.ts';
import type { Entry, Pair } from './plan.ts';
import { compareWith, donePoints, focus, openPoints } from './weak.ts';

const e = (day: string, more: Partial<Entry>): Entry => ({ at: `2027-01-${day}T10:00:00.000Z`, kind: 'speak', secs: 60, ...more });
const wrong = (said: string, natural: string, point?: string): Pair => ({ said, natural, wrong: true, ...(point ? { point } : {}) });
const ID = '2027-01-05T10:00:00.000Z#0';
const twice = [e('05', { better: [wrong('Ich habe gegangen', 'Ich bin gegangen')] }), e('06', { better: [wrong('Er hat gefahren', 'Er ist gefahren', ID)] })];

test('a mistake shows up once it comes back, with the latest sentence', () => {
  assert.equal(openPoints(twice.slice(0, 1)).length, 0);
  assert.deepEqual(openPoints(twice).map((w) => [w.id, w.said, w.times]), [[ID, 'Er hat gefahren', 2]]);
});
test('two in one talk count once, and an unusual sentence is no mistake', () => {
  assert.equal(openPoints([e('05', { better: [wrong('a', 'b'), wrong('c', 'd', ID)] })]).length, 0);
  assert.equal(compareWith([e('05', { better: [{ said: 'a', natural: 'b', wrong: false }] })]).length, 0);
});
test('right on three different days, and it stays; wrong again starts over', () => {
  const good = (d: string) => e(d, { good: [ID] });
  assert.equal(openPoints([...twice, good('07'), good('07'), good('08')])[0].days.length, 2);
  const three = [...twice, good('07'), good('08'), good('09')];
  assert.equal(openPoints(three).length, 0);
  assert.equal(donePoints(three)[0].id, ID);
  assert.equal(focus(three).length, 0);
  const again = [...three, e('12', { better: [wrong('Ich habe gekommen', 'Ich bin gekommen', ID)], good: [ID] })];
  assert.deepEqual(openPoints(again)[0].days, []);
});
test('Claude names earlier mistakes by number; numbers that do not exist are ignored', () => {
  const answer = (same: number, good: number[]) => JSON.stringify({ pairs: [{ said: 'er hat gefahren', natural: 'er ist gefahren', kind: 'mistake', same }], good, more: false, fit: 'at', reply: '' });
  const before = compareWith([...twice, e('07', { better: [wrong('mit der Bus', 'mit dem Bus')] })]);
  const got = readBetter(answer(1, [1, 2, 9]), 'gestern er hat gefahren', before);
  assert.equal(got.pairs[0].point, ID);
  assert.deepEqual(got.good, [before[1].id]);
  assert.equal(readBetter(answer(7, []), 'er hat gefahren', before).pairs[0].point, undefined);
});
