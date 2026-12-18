// Tests what a prompt card shows: the first sentence as a headline, and the rest clipped at a word.
import assert from 'node:assert/strict';

const { cardSplit, clipParts } = await import('@/lib/card');
const { previewParts } = await import('@/lib/format');

const text = (parts: { text: string }[]) => parts.map((p) => p.text).join('');

const split = cardSplit(previewParts('Explain {{topic|black holes}} to someone smart. Start with one analogy.'));
assert.equal(text(split.head), 'Explain black holes to someone smart.');
assert.equal(split.head[1].blank, 'filled');
assert.equal(text(split.rest), 'Start with one analogy.');

// No sentence end soon enough: no headline.
const long = cardSplit(previewParts('word '.repeat(60) + 'end.'));
assert.equal(long.head.length, 0);
assert.ok(text(long.rest).startsWith('word word'));

// A sentence ending at the end of the prompt is all headline.
const one = cardSplit(previewParts('Summarise {{text}}.'));
assert.equal(text(one.head), 'Summarise text.');
assert.equal(one.rest.length, 0);

assert.equal(text(clipParts([{ text: 'one two three four' }], 9)), 'one two…');
assert.equal(text(clipParts([{ text: 'short' }], 20)), 'short');
assert.equal(text(clipParts([{ text: 'ab ' }, { text: 'blank name', blank: 'empty' }], 5)), 'ab …');
console.log('card: all cases pass');

const { clipBody } = await import('@/lib/card');
assert.equal(clipBody('short', 10), 'short');
assert.equal(clipBody('one two three four', 10), 'one two…');
assert.equal(clipBody('Write about {{topic|cats}} today', 16), 'Write about…');
console.log('card clipBody: all cases pass');
