import assert from 'node:assert/strict';
import { test } from 'node:test';
import { todayQueue, type Word } from './memory.ts';
import { addAnswer, ALL, cardsWon, closeDay, closeWords, dayKey, enough, finish, firstMonday, mondayOf, NO_DAYS, partsThisWeek, partsToday, place, startYear, weekOf, wordsOver, type Days } from './week.ts';

const words = (d: Days, now: Date, left: number, free: boolean) => closeDay(addAnswer(d, now), now, left, free, 0, true);
const having = (n: number, day = '2027-01-05'): Days => ({ ...NO_DAYS, done: Array<string>(n).fill(day) });

test('report weeks run from Monday to Sunday and begin with 1', () => {
  startYear('2027-01-04');
  assert.equal(weekOf(new Date(2027, 0, 10, 23, 59)), 1);
  assert.equal(weekOf(new Date(2027, 0, 11)), 2);
  assert.equal(weekOf(new Date(2027, 5, 7)), 23); // after the clocks change
  assert.equal(weekOf(new Date(2026, 11, 30)), 1);
});
test('week 1 is the week in which somebody really began, also when January was planned', () => {
  const now = new Date(2026, 11, 31);
  assert.equal(mondayOf(new Date(2027, 0, 3, 23)), '2026-12-28');
  assert.equal(firstMonday(['2026-12-29', new Date(2026, 11, 30, 9).toISOString()], '2027-01-04', now), '2026-12-28');
  assert.equal(firstMonday([], undefined, now), '2026-12-28');
  assert.equal(firstMonday(['2027-02-10'], '2027-01-04', now), '2027-01-04');
});
test('without Claude the words make one part a day, when nothing is left', () => {
  const now = new Date(2027, 0, 5, 9);
  let d = words(NO_DAYS, now, 3, false);
  assert.deepEqual(d.done, []);
  d = words(d, now, 0, false);
  d = words(d, now, 0, true);
  assert.deepEqual(d.done, [dayKey(now)]);
});
test('flash cards alone need ten answers, and the count restarts each day', () => {
  let d: Days = NO_DAYS;
  for (let i = 0; i < 9; i++) d = words(d, new Date(2027, 0, 5), 0, true);
  assert.equal(d.done.length, 0);
  assert.equal(words(d, new Date(2027, 0, 6), 0, true).done.length, 0);
  assert.equal(words(d, new Date(2027, 0, 5), 0, true).done.length, 1);
  assert.equal(words(d, new Date(2027, 0, 5), 2, true).done.length, 0);
});
test('with Claude a part needs its unit and the words, and two units are two parts', () => {
  const now = new Date(2027, 0, 5);
  const d = addAnswer(NO_DAYS, now);
  assert.equal(closeDay(d, now, 0, false, 0, false).done.length, 0);
  assert.equal(closeDay(d, now, 2, false, 1, false).done.length, 0);
  const one = closeDay(d, now, 0, false, 1, false);
  assert.equal(one.done.length, 1);
  assert.equal(closeDay(one, now, 0, false, 1, false).done.length, 1);
  assert.equal(closeDay(one, now, 0, false, 2, false).done.length, 2);
  // Two units first, the words afterwards.
  assert.equal(closeDay(d, now, 0, false, 2, false).done.length, 2);
});
test('five parts win a card, on five days or on two', () => {
  assert.equal(cardsWon(having(4)), 0);
  assert.deepEqual(place(having(4)), { card: 1, parts: 4, over: false });
  assert.equal(cardsWon({ ...NO_DAYS, done: ['2026-12-29', '2026-12-29', '2027-01-20', '2027-01-20', '2027-01-20'] }), 1);
  assert.deepEqual(place(having(5)), { card: 2, parts: 0, over: false });
  assert.deepEqual(place(having(ALL + 3)), { card: 50, parts: 5, over: true });
});
test('the pace says when it is enough for a day and for a week', () => {
  const now = new Date(2027, 0, 9); // a Saturday
  const week = (n: number) => ({ ...NO_DAYS, done: ['2027-01-03', ...[4, 5, 6, 7, 8].map((x) => `2027-01-0${x}`).slice(0, n)] });
  assert.equal(partsThisWeek(week(5), now), 5);
  assert.equal(enough(week(5), 5, now), true);
  assert.equal(enough(week(4), 5, now), false);
  assert.equal(enough(week(5), 7, now), false);
  const today = having(1, '2027-01-09');
  assert.equal(partsToday(today, now), 1);
  assert.deepEqual([enough(today, 5, now), enough(today, 7, now), enough(today, 10, now)], [true, true, false]);
});
test('a faster pace ends sooner, counted from what is left', () => {
  const now = new Date(2026, 11, 31);
  assert.equal(dayKey(finish(NO_DAYS, 10, now)), '2027-06-24');
  assert.equal(dayKey(finish(NO_DAYS, 5, now)), '2027-12-16');
  assert.equal(dayKey(finish(having(240), 10, now)), '2027-01-07');
  assert.equal(dayKey(finish(having(ALL + 9), 5, now)), '2026-12-31');
});
test('words finished before the text stay finished, whatever is added later that day', () => {
  const now = new Date(2027, 0, 5, 10);
  const new_ = (id: string, more: object = {}): Word => ({ id, typed: id, place: '', addedAt: now.toISOString(), forgot: 0, info: { word: id, plural: '', german: 'g', portuguese: 'p', sentences: [{ text: 'a x', hit: 'x' }] }, ...more });
  const left = (list: Word[], d: Days, at = now) => { const q = todayQueue(list, at, wordsOver(d, at)); return q.reviews.length + q.fresh.length; };
  // Words done, text opened, then words marked and heard, the text used: the part counts at once.
  const d = closeWords(NO_DAYS, left([], NO_DAYS), now);
  const list = [new_('markiert', { from: 'Ein Satz.' }), new_('gehört')];
  assert.equal(left(list, d), 0);
  assert.equal(closeDay(d, now, left(list, d), false, 1, false).done.length, 1);
  assert.equal(left(list, d, new Date(2027, 0, 6, 10)), 2);
  // Words that were left when the text was opened are still left afterwards, and marked ones do not join them.
  const early = closeWords(NO_DAYS, left(list, NO_DAYS), now);
  assert.equal(left(list, early), 1);
  assert.equal(closeDay(early, now, left(list, early), false, 1, false).done.length, 0);
});
