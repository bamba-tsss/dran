import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addAnswer, closeDay, dayKey, daysThisWeek, NO_DAYS, weekOf, wonWeeks, type Days } from './week.ts';

const countAnswer = (d: Days, now: Date, left: number, free: boolean) => closeDay(addAnswer(d, now), now, left, free, 'none');

test('weeks run from Monday to Sunday and stay between 0 and 50', () => {
  assert.equal(weekOf(new Date(2026, 11, 29)), 0);
  assert.equal(weekOf(new Date(2027, 0, 3, 23)), 0);
  assert.equal(weekOf(new Date(2027, 0, 4)), 1);
  assert.equal(weekOf(new Date(2027, 0, 10, 23, 59)), 1);
  assert.equal(weekOf(new Date(2027, 0, 11)), 2);
  assert.equal(weekOf(new Date(2027, 5, 7)), 23); // after the clocks change
  assert.equal(weekOf(new Date(2027, 11, 31)), 50);
});
test('a day counts once, when nothing is left', () => {
  const now = new Date(2027, 0, 5, 9);
  let d = countAnswer(NO_DAYS, now, 3, false);
  assert.deepEqual(d.done, []);
  d = countAnswer(d, now, 0, false);
  d = countAnswer(d, now, 0, true);
  assert.deepEqual(d.done, [dayKey(now)]);
});
test('flash cards alone need ten answers, and the count restarts each day', () => {
  let d: Days = NO_DAYS;
  for (let i = 0; i < 9; i++) d = countAnswer(d, new Date(2027, 0, 5), 0, true);
  assert.equal(d.done.length, 0);
  assert.equal(countAnswer(d, new Date(2027, 0, 6), 0, true).done.length, 0);
  assert.equal(countAnswer(d, new Date(2027, 0, 5), 0, true).done.length, 1);
});
test('flash cards never count while words are due', () => {
  let d: Days = NO_DAYS;
  for (let i = 0; i < 15; i++) d = countAnswer(d, new Date(2027, 0, 5), 2, true);
  assert.equal(d.done.length, 0);
});
test('five days win the week; days of practice before the start win none', () => {
  const done = [4, 5, 6, 7, 8].map((n) => `2027-01-0${n}`);
  const d = { done: ['2026-12-29', ...done], day: '', count: 0 };
  assert.equal(daysThisWeek(d, new Date(2027, 0, 9)), 5);
  assert.equal(daysThisWeek(d, new Date(2027, 0, 11)), 0);
  assert.equal(daysThisWeek(d, new Date(2026, 11, 30)), 1);
  assert.deepEqual(wonWeeks(d).slice(0, 2), [true, false]);
  assert.equal(wonWeeks({ ...d, done: done.slice(1) })[0], false);
});
test('with a topic, the day counts only when words and the unit are both done', () => {
  const now = new Date(2027, 0, 5);
  const d = addAnswer(NO_DAYS, now);
  assert.equal(closeDay(d, now, 0, false, 'open').done.length, 0);
  assert.equal(closeDay(d, now, 2, false, 'done').done.length, 0);
  assert.equal(closeDay(NO_DAYS, now, 0, false, 'done').done.length, 1);
  assert.equal(closeDay(NO_DAYS, now, 0, false, 'none').done.length, 0);
});
