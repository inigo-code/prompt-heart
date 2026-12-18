// Tests the prompt book: sections in category order, blanks printed as labels, and nothing in a prompt read as markup.
import assert from 'node:assert/strict';

const { bookHtml, bookSections, printText } = await import('@/lib/promptBook');

const base = { tags: [], pinned: false, images: [], copyCount: 0, createdAt: 0, updatedAt: 0, lastCopiedAt: null, modifiedAt: 0, deletedAt: null };
const folders = [
  { id: 'w', name: 'Writing', color: '#F2B84B', createdAt: 0, updatedAt: 0, modifiedAt: 0, deletedAt: null },
  { id: 's', name: 'Smart', color: '#5B8DEF', rules: { minCopies: 1 }, createdAt: 0, updatedAt: 0, modifiedAt: 0, deletedAt: null },
  { id: 'c', name: 'Coding', color: '#5B8DEF', createdAt: 0, updatedAt: 0, modifiedAt: 0, deletedAt: null },
] as never[];
const prompts = [
  { ...base, id: '1', title: 'Code review', body: 'Review {{code}}', folderId: 'c' },
  { ...base, id: '2', title: 'Blog <post>', body: 'Write about {{topic|cats}} in {{tone|warm|dry}}', folderId: 'w', tags: ['blog'] },
  { ...base, id: '3', title: 'Loose', body: 'Plain', folderId: null },
  { ...base, id: '4', title: 'Gone', body: 'x', folderId: 'w', deletedAt: 5 },
] as never[];

const sections = bookSections(prompts, folders);
assert.deepEqual(sections.map((s) => [s.name, s.prompts.length]), [['Writing', 1], ['Coding', 1], ['Uncategorised', 1]]);
assert.deepEqual(sections.map((s) => s.key), ['w', 'c', null]);
assert.equal(sections[0].paper, '#F7D774');
assert.deepEqual(bookSections(prompts, folders, new Set(['c'])).map((s) => s.name), ['Coding']);

assert.equal(printText('Review {{code}}'), 'Review <span class="blank">code</span>');
assert.equal(printText('About {{topic|cats}}'), 'About <span class="mark">cats</span>');
assert.equal(printText('In {{tone|warm|dry}}'), 'In <span class="blank">tone</span>');
assert.equal(printText('**Bold** <b>'), '<b>Bold</b> &lt;b&gt;');

const html = bookHtml({ title: 'My <prompts>', author: 'Maya', sections, date: new Date(2026, 11, 18) });
assert.ok(html.includes('<h1>My &lt;prompts&gt;</h1>'));
assert.ok(html.includes('Maya · 3 prompts · December 2026'));
assert.ok(html.includes('Blog &lt;post&gt;') && !html.includes('Blog <post>'));
assert.ok(html.includes('#blog'));
assert.ok(!html.includes('class="badge"'), 'no badge unless it is asked for');
const gold = { name: 'Grand Patron', color: '#E9C97C', ink: '#1A1206', filled: true };
const badged = bookHtml({ title: 'Mine', author: 'Maya <3', badge: gold, sections, date: new Date(2026, 11, 18) });
assert.ok(badged.includes('<span>Maya &lt;3</span><span class="badge"') && badged.includes('Grand Patron</span>'));
assert.ok(badged.includes('<p class="meta">3 prompts · December 2026</p>'));
const nameless = bookHtml({ title: 'Mine', badge: gold, sections });
assert.ok(nameless.includes('<div class="by"><span class="badge"'));
assert.equal((html.match(/<section /g) ?? []).length, 3);
console.log('promptBook: all cases pass');
