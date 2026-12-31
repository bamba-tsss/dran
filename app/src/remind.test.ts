import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AHEAD, firstRemind, moments, timeOf, toggleDay, type Remind } from './remind.ts';
import { dayKey, NO_DAYS, type Days } from './week.ts';

const every: Remind = { hour: 7, minute: 5, days: [0, 1, 2, 3, 4, 5, 6] };
const did = (...done: string[]): Days => ({ ...NO_DAYS, done });
const thursday = (h: number, m = 0) => new Date(2026, 11, 31, h, m);

test('reminds at the chosen time, today only if it is still to come', () => {
  const early = moments(every, NO_DAYS, 7, thursday(7));
  assert.equal(early.length, AHEAD);
  assert.deepEqual([dayKey(early[0]), early[0].getHours(), early[0].getMinutes()], ['2026-12-31', 7, 5]);
  assert.equal(dayKey(moments(every, NO_DAYS, 7, thursday(7, 5))[0]), '2027-01-01');
});
test('only on the chosen days, Monday first', () => {
  const list = moments({ ...every, days: [0, 6] }, NO_DAYS, 5, thursday(6));
  assert.deepEqual(list.slice(0, 3).map(dayKey), ['2027-01-03', '2027-01-04', '2027-01-10']);
});
test('stays quiet once the day has its parts, and comes back tomorrow', () => {
  assert.equal(dayKey(moments(every, did('2026-12-31'), 5, thursday(6))[0]), '2027-01-01');
  // Two parts a day: one is not enough.
  assert.equal(dayKey(moments(every, did('2026-12-31'), 10, thursday(6))[0]), '2026-12-31');
});
test('stays quiet for the rest of a week that has its parts', () => {
  const full = did('2026-12-28', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-30');
  assert.equal(dayKey(moments(every, full, 5, thursday(6))[0]), '2027-01-04');
});
test('the hour stays the same when the clocks change', () => {
  const list = moments(every, NO_DAYS, 7, new Date(2027, 2, 20, 6));
  assert.ok(list.every((d) => d.getHours() === 7 && d.getMinutes() === 5));
});
test('days go on and off, but never all off', () => {
  const r = { ...every, days: [2] };
  assert.deepEqual(toggleDay(r, 0).days, [0, 2]);
  assert.deepEqual(toggleDay(r, 2).days, [2]);
  assert.equal(timeOf(r), '07:05');
  assert.equal(firstRemind(5).days.length, 5);
  assert.equal(firstRemind(7).days.length, 7);
});
