// Tests Share as a link: codes, what goes on the page, reading a page back, and finding a code in pasted text.
import assert from 'node:assert/strict';

const { codeFrom, linkLabel, linkUrl, newCode, readPage, snapshot } = await import('@/lib/shareLinks');

// Codes: eight characters, none of l, o, 0 or 1.
const fixed = (n: number) => new Uint8Array(Array.from({ length: n }, (_, i) => i * 37));
assert.match(newCode(fixed), /^[a-km-np-z2-9]{8}$/);
for (let i = 0; i < 200; i++) assert.match(newCode(), /^[a-km-np-z2-9]{8}$/);
assert.equal(linkUrl('k4t9abcd'), 'https://heartapps.github.io/prompt-heart/p/#k4t9abcd');
assert.equal(linkLabel('k4t9abcd'), 'heartapps.github.io/prompt-heart/p/#k4t9abcd');

// Only the words go out: no images, counts or dates; a chain keeps its steps (notes stay private).
const p = (extra = {}) => ({
  id: 'p', title: '  ', body: 'Hi', folderId: null, tags: ['a'], pinned: true, images: ['img1'],
  copyCount: 9, createdAt: 1, updatedAt: 2, lastCopiedAt: 3, modifiedAt: 4, deletedAt: null, ...extra,
});
assert.deepEqual(snapshot([p()]), [{ title: 'Untitled', body: 'Hi', tags: ['a'] }]);
const chain = p({ title: 'C', body: '**1. A**\nx\n\n**2. B**\ny', steps: [{ title: 'A', body: 'x', note: 'secret' }, { title: 'B', body: 'y' }] });
assert.deepEqual(snapshot([chain])[0].steps, [{ title: 'A', body: 'x' }, { title: 'B', body: 'y' }]);
assert.equal(JSON.stringify(snapshot([chain])).includes('secret'), false, 'notes to yourself never go on a page');

// Reading a page back, skipping anything odd.
const page = readPage({ kind: 'folder', title: 'Writing', prompts: [{ title: 'a', body: 'b', tags: ['x', 3] }, { nope: 1 }], author: ' ', updated_at: 'T' });
assert.deepEqual(page, { kind: 'folder', title: 'Writing', prompts: [{ title: 'a', body: 'b', tags: ['x'] }], author: null, updatedAt: 'T' });
assert.equal(readPage({ kind: 'folder', title: 'W', prompts: [] }), null);
assert.equal(readPage({ kind: 'evil', title: 'W', prompts: [{ title: 'a', body: 'b' }] }), null);
assert.equal(readPage(null), null);

// A code from a page address, an app link, or on its own.
assert.equal(codeFrom('https://heartapps.github.io/prompt-heart/p/#k4t9abcd'), 'k4t9abcd');
assert.equal(codeFrom('promptnotes://link/K4T9ABCD'), 'k4t9abcd');
assert.equal(codeFrom(' k4t9abcd '), 'k4t9abcd');
assert.equal(codeFrom('see https://x.y/p/#k4t9abcd please'), 'k4t9abcd');
assert.equal(codeFrom('hello'), null);
assert.equal(codeFrom('k4t9abcdextra'), null);
console.log('shareLinks: all cases pass');
