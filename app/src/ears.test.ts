import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heardIn, lacking, otherEars, speechRequest } from './ears.ts';
import { freeSystem, readBetter } from './teach.ts';

test('the first language and English are heard too', () => {
  assert.deepEqual(otherEars('Português (Brasil)').map((x) => x.locale), ['pt-BR', 'en-US']);
  assert.deepEqual(otherEars('Brazilian Portuguese').map((x) => x.locale), ['pt-BR', 'en-US']);
  assert.deepEqual(otherEars('Português europeu').map((x) => x.locale), ['pt-PT', 'en-US']);
  assert.deepEqual(otherEars('English').map((x) => x.locale), ['en-US']);
  assert.deepEqual(otherEars('Klingonisch').map((x) => x.locale), ['en-US']);
});
test('Claude gets the other hearings only where there are any', () => {
  const plain = speechRequest([{ text: 'Hallo', secs: 2 }]);
  assert.equal(plain, '{"kind":"speech","said":"Hallo"}');
  assert.equal(heardIn(plain), '');
  const r = JSON.parse(speechRequest([{ text: 'Hallo', secs: 2, also: [{ lang: 'English', text: ' ' }] }, { text: 'ich habe eine Dead Lein', secs: 4, also: [{ lang: 'English', text: 'is harbor deadline' }] }]));
  assert.equal(r.said, 'Hallo\nich habe eine Dead Lein');
  assert.deepEqual(r.heard_again, [{ German: 'ich habe eine Dead Lein', English: 'is harbor deadline' }]);
});
const answer = (x: object) => JSON.stringify({ pairs: [], good: [], more: false, fit: 'at', reply: '', ...x });
const gap = { heard: 'Dead Lein', word: 'deadline', german: 'die Frist', sentence: 'Ich habe morgen eine Frist.' };
test('a word that was missing is not a mistake, and must really have been heard', () => {
  const source = 'ich habe morgen eine Dead Lein und ich bin müde weil ich habe gearbeitet';
  const pairs = [{ said: 'eine Dead Lein', natural: 'eine Frist', kind: 'mistake' }, { said: 'weil ich habe gearbeitet', natural: 'weil ich gearbeitet habe', kind: 'mistake' }];
  const r = readBetter(answer({ pairs, gaps: [gap] }), source, [], 'is harbor morgan deadline');
  assert.deepEqual(r.gaps, [{ word: 'deadline', german: 'die Frist', sentence: 'Ich habe morgen eine Frist.' }]);
  assert.deepEqual(r.pairs.map((p) => p.said), ['weil ich habe gearbeitet']);
  // Never heard in any language: made up.
  assert.deepEqual(readBetter(answer({ gaps: [gap] }), source, [], 'is harbor morgan').gaps, []);
  assert.deepEqual(readBetter(answer({ gaps: [{ ...gap, heard: 'nie gesagt' }] }), source, [], 'deadline').gaps, []);
  // Typed, or understood as it was: the word itself stands in the text.
  assert.equal(readBetter(answer({ gaps: [{ ...gap, heard: 'deadline' }] }), 'Meine deadline ist morgen').gaps.length, 1);
});
test('missing words come back in the talks, the latest first and each once', () => {
  const g = (german: string) => ({ word: 'x', german, sentence: '' });
  assert.deepEqual(lacking([{ gaps: [g('die Frist')] }, {}, { gaps: [g('der Vermieter'), g('die Frist')] }]), ['die Frist', 'der Vermieter']);
  assert.match(freeSystem(5, [], [], [], '2026-12-31', 'Português', ['die Frist']), /die Frist/);
});
