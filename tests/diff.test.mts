// Tests Compare versions' word-by-word differences.
import assert from 'node:assert/strict';

const { describeChange, diffWords, newerText, putBack, summarize, tokenize } = await import('@/lib/diff');

const before = 'You are a helpful senior engineer reviewing a pull request. List bugs and edge cases. Point out anything hard to read, then rewrite the code.';
const after = 'You are a senior engineer reviewing a pull request. List bugs and edge cases, worst first. Point out anything hard to read, then suggest a corrected version.';
const d = diffWords(before, after);

// The parts add back up to each side.
assert.equal(newerText(d), after);
assert.equal(d.parts.filter((p) => p.kind !== 'added').map((p) => p.text).join(''), before);

// Three changes, read the way the board lists them.
assert.deepEqual(d.changes.map(describeChange), ['Removed “helpful”', 'Added “, worst first”', '“rewrite the code” became “suggest a corrected version”']);
assert.equal(summarize(d), '3 changes · 6 words added, 4 removed');

// Putting back one change leaves the others.
assert.equal(putBack(d, 0), after.replace('a senior', 'a helpful senior'));
assert.equal(putBack(d, 2), after.replace('suggest a corrected version', 'rewrite the code'));

// No change, a change at the very start and at the very end.
assert.equal(summarize(diffWords('same words', 'same words')), 'No changes');
assert.deepEqual(diffWords('one two', 'zero one two').changes.map(describeChange), ['Added “zero”']);
assert.deepEqual(diffWords('one two', 'one').changes.map(describeChange), ['Removed “two”']);
assert.equal(newerText(diffWords('', 'all new')), 'all new');
assert.equal(diffWords('all gone', '').changes.length, 1);

// Spacing alone is not a change.
assert.equal(diffWords('a  b', 'a b').changes.length, 0);
assert.equal(newerText(diffWords('a  b', 'a b')), 'a b');

// Tamil words hold together, marks and all.
assert.deepEqual(tokenize('வணக்கம் உலகம்'), ['வணக்கம்', ' ', 'உலகம்']);
assert.deepEqual(diffWords('வணக்கம் உலகம்', 'வணக்கம் நண்பா').changes.map(describeChange), ['“உலகம்” became “நண்பா”']);

// A long prompt with one change stays quick and right.
const long = Array.from({ length: 3000 }, (_, i) => `word${i}`).join(' ');
const t = Date.now();
const big = diffWords(long, long.replace('word1500', 'changed'));
assert.ok(Date.now() - t < 500, 'quick on a long prompt');
assert.equal(big.changes.length, 1);
// Two very different texts still come out right.
const x = diffWords('a b c d e f g', 'g f e d c b a');
assert.equal(newerText(x), 'g f e d c b a');
console.log('diff: all cases pass');
