import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBackup, readBackup } from './backup.ts';

test('a backup comes back complete, and anything else is refused', () => {
  const items = [{ key: 'word:1', json: '{"a":"ä"}' }, { key: 'days', json: '{}' }];
  const text = makeBackup(items, [{ x: 1 }], new Date(2027, 0, 4));
  assert.deepEqual(readBackup(text)!.items, items);
  assert.equal(readBackup(text)!.reviews.length, 1);
  assert.equal(readBackup(text.slice(0, -5)), null);
  assert.equal(readBackup('{"app":"forma"}'), null);
  assert.equal(readBackup(text.replace('"key":"days"', '"key":"word:1"')), null);
  assert.equal(readBackup(makeBackup([{ key: 'a', json: '{' }], [], new Date())), null);
});
