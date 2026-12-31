import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wordsSystem } from './complete.ts';
import { SPOKEN } from './level.ts';
import { LONG_SYSTEM, readLong } from './library.ts';
import { meetSystem } from './me.ts';
import { HEAR, HEAR_EASY, HEAR_HARD } from './startTest.ts';
import { freeSystem, PACK_SYSTEM, readRewrite, REWRITE_SYSTEM, rewriteRequest, talkSystem } from './teach.ts';

const q = { ask: 'F', options: ['a', 'b', 'c'], right: 0 };
const x = { title: 'T', lines: [{ who: '', text: 'Hallo.' }], questions: [q], words: [] };
const german = (r: string) => JSON.parse(r).german;

test('everything Claude writes or says is asked for as people talk', () => {
  for (const s of [PACK_SYSTEM, REWRITE_SYSTEM, LONG_SYSTEM, meetSystem(4, 'x'), wordsSystem(4, 'x'), freeSystem(4, [], [], [], '', 'x'), talkSystem('talk', '', [], 4, [], [], 'x')]) assert.ok(s.includes(SPOKEN));
});
test('a text keeps its kind of German when it gets easier', () => {
  assert.equal(german(rewriteRequest(x, 4)), 'spoken');
  assert.equal(german(rewriteRequest({ ...x, written: true }, 4)), 'written');
  assert.equal(german(rewriteRequest(x, 4, true, true)), 'as it is');
  assert.equal(readRewrite(JSON.stringify(x), { ...x, written: true }, 4).written, true);
  assert.equal(readRewrite(JSON.stringify(x), x, 4).written, false);
});
test('written German is remembered, and spoken is the rule', () => {
  assert.equal(readLong(JSON.stringify({ ...x, written: true }), 4).written, true);
  assert.equal(readLong(JSON.stringify(x), 4).written, false);
});
test('what is heard in the first test sounds like somebody talking', () => {
  for (const t of [HEAR, HEAR_EASY, HEAR_HARD]) assert.doesNotMatch(t.lines[0].text, /\b(sah|stand|kam|sagte|fragte|klingelte|machte|ging|blieb|ließ|tat|brach|hielt)\b/);
});
