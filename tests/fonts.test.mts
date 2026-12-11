import assert from 'node:assert/strict';
import { test } from 'node:test';

import { faceName, fonts, withFace } from '../src/lib/fonts.ts';

test('every weight maps to a loaded cut', () => {
  assert.equal(faceName(fonts.body, '600'), 'Figtree-600');
  assert.equal(faceName(fonts.body, 'bold'), 'Figtree-700');
  assert.equal(faceName(fonts.body, undefined), 'Figtree-400');
  assert.equal(faceName(fonts.body, '900'), 'Figtree-800');
  assert.equal(faceName(fonts.body, 300), 'Figtree-400');
  assert.equal(faceName(fonts.head, '800'), 'Bricolage-800');
  assert.equal(faceName(fonts.head, '600'), 'Bricolage-700');
  assert.equal(faceName(fonts.head, 400), 'Bricolage-700');
});

test('withFace drops the weight and names the cut', () => {
  assert.deepEqual(withFace({ fontWeight: '600', fontSize: 15 }), { fontFamily: 'Figtree-600', fontSize: 15 });
  assert.deepEqual(withFace({ fontFamily: fonts.head, fontWeight: '800' }), { fontFamily: 'Bricolage-800' });
  assert.deepEqual(withFace({ fontStyle: 'italic' }), { fontFamily: 'Figtree-400i' });
  assert.deepEqual(withFace({ fontFamily: fonts.head, fontStyle: 'italic', fontWeight: '800' }), { fontFamily: 'Bricolage-800', fontStyle: 'italic' });
  assert.deepEqual(withFace({ fontFamily: 'monospace', fontWeight: '700' }), { fontFamily: 'monospace', fontWeight: '700' });
});
