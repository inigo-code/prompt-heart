import assert from 'node:assert/strict';
import { test } from 'node:test';

import { withMintAccent } from '../src/settings/accent.ts';

test('dropped accents move to mint, once', () => {
  assert.equal(withMintAccent({ accent: 'green', accentVersion: 2 }).accent, 'mint');
  assert.equal(withMintAccent({ accent: 'violet', accentVersion: 2 }).accent, 'mint');
  assert.equal(withMintAccent({ accent: 'violet', accentVersion: 2 }).accentVersion, 3);
});

test('accents that still exist are kept', () => {
  assert.equal(withMintAccent({ accent: 'amber', accentVersion: 2 }).accent, 'amber');
  assert.equal(withMintAccent({ accent: 'blue', accentVersion: 2 }).accent, 'blue');
  assert.equal(withMintAccent({ accent: 'rose', accentVersion: 3 }).accent, 'rose');
});

test('the old amber default still becomes mint', () => {
  assert.equal(withMintAccent({ accent: 'amber' }).accent, 'mint');
  assert.equal(withMintAccent({}).accent, 'mint');
});
