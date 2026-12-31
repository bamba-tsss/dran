import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addFact, addJob, dropFact, editFact, freshJobs, known, MOST, NOBODY, notesRequest, takeNotes, talked, transcript, wipe, type Me } from './me.ts';
import { freeStart, freeSystem, recent, talkSystem, topicsRequest } from './teach.ts';

const now = new Date('2027-01-10T10:00:00Z');
const answer = (x: object) => JSON.stringify({ add: [], change: [], drop: [], ...x });
const with_ = (...texts: string[]): Me => takeNotes(NOBODY, answer({ add: texts.map((text) => ({ about: 'life', text })) }), now);

test('Claude can add, change and drop its own notes', () => {
  const a = with_('Lebt in Bremen.', 'Hat einen Hund.');
  assert.equal(new Set(a.facts.map((f) => f.id)).size, 2);
  const b = takeNotes(a, answer({ change: [{ id: a.facts[0].id, text: 'Lebt in Kiel.' }], drop: [a.facts[1].id], add: [{ about: 'likes', text: 'lebt in kiel' }] }), now);
  assert.deepEqual(b.facts.map((f) => f.text), ['Lebt in Kiel.']);
});
test('what the person wrote is never changed or dropped by Claude', () => {
  const a = with_('Lebt in Bremen.');
  const b = addFact(editFact(a, a.facts[0].id, 'Lebt in Ulm.'), 'why', 'Will in Ulm bleiben.', now);
  const c = takeNotes(b, answer({ change: [{ id: b.facts[0].id, text: 'Lebt in Rom.' }], drop: b.facts.map((f) => f.id) }), now);
  assert.deepEqual(c.facts.map((f) => f.text), ['Lebt in Ulm.', 'Will in Ulm bleiben.']);
});
test('a deleted note does not come back, unless the person writes it again', () => {
  const a = with_('Mag Opern.');
  const b = dropFact(a, a.facts[0].id);
  assert.equal(takeNotes(b, answer({ add: [{ about: 'likes', text: 'mag Opern' }] }), now).facts.length, 0);
  assert.match(notesRequest(b, { at: now.toISOString(), from: 'talk', text: 'x' }), /"deleted":\["Mag Opern\."\]/);
  assert.deepEqual(addFact(b, 'likes', 'Mag Opern.', now).gone, []);
});
test('news gets old, the rest stays, and switched off sends nothing', () => {
  const a = takeNotes(NOBODY, answer({ add: [{ about: 'lately', text: 'Zieht bald um.' }, { about: 'likes', text: 'Kocht gern.' }] }), now);
  assert.deepEqual(known(a, now), ['Zieht bald um. (2027-01-10)', 'Kocht gern.']);
  assert.deepEqual(known(a, new Date('2027-03-10')), ['Kocht gern.']);
  assert.deepEqual(known({ ...a, off: true }, now), []);
});
test('there is a limit, and the notes of the person survive it', () => {
  let me = addFact(NOBODY, 'life', 'Meins.', new Date('2026-01-01'));
  for (let i = 0; i < 5; i++) me = takeNotes(me, answer({ add: Array.from({ length: 10 }, (_, n) => ({ about: 'life', text: `Notiz ${i} ${n}` })) }), new Date(now.getTime() + i * 1000));
  assert.equal(me.facts.length, MOST);
  assert.equal(me.facts[0].text, 'Meins.');
  assert.ok(!me.facts.some((f) => f.text === 'Notiz 0 0'));
});
test('waiting talks are kept for a week, five at most', () => {
  let me = NOBODY;
  for (let i = 0; i < 7; i++) me = addJob(me, { at: now.toISOString(), from: 'talk', text: `${i}` });
  assert.deepEqual(me.todo.map((j) => j.text), ['2', '3', '4', '5', '6']);
  assert.equal(freshJobs(me, new Date('2027-01-12')).length, 5);
  assert.equal(freshJobs(me, new Date('2027-01-20')).length, 0);
});
test('the notes reach topics and talks, and nothing is claimed without them', () => {
  assert.match(topicsRequest([], [], ['Kocht gern.']), /Kocht gern/);
  assert.match(talkSystem('talk', 'Essen', [], 4, [], ['Kocht gern.']), /Kocht gern/);
  assert.doesNotMatch(talkSystem('talk', 'Essen', [], 4, [], []), /already know/);
  assert.equal(transcript([{ role: 'assistant', content: 'Und du?' }, { role: 'user', content: 'Gut.' }]), 'Partner: Und du?\nLearner: Gut.');
});
test('talks are remembered with their day, twenty at most, and can be forgotten', () => {
  let me = NOBODY;
  for (let i = 0; i < 25; i++) me = takeNotes(me, answer({ talk: `Gespräch ${i}` }), now, `2027-01-10T10:00:${10 + i}Z`);
  assert.equal(me.talks.length, 20);
  assert.equal(takeNotes(me, answer({ talk: ' ' }), now).talks.length, 20);
  assert.deepEqual(talked(me, 1), ['2027-01-10: Gespräch 24']);
  assert.match(freeSystem(4, [], [], talked(me), '2027-01-12'), /Gespräch 24/);
  assert.deepEqual([talked({ ...me, off: true }), wipe(me).talks], [[], []]);
});
test('a long talk is cut in the middle and still takes turns', () => {
  const log = Array.from({ length: 81 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', i }));
  const cut = recent(log);
  assert.equal(cut.at(-1)!.i, 80);
  assert.ok(cut.every((m, n) => (n % 2 ? 'assistant' : 'user') === m.role));
  assert.equal(recent(log.slice(0, 9)).length, 9);
  assert.match(freeStart(' Dark '), /Mein Thema: Dark\)/);
});
