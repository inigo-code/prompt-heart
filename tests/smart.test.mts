// Tests smart categories (rules read as a sentence) and categories inside categories.
import assert from 'node:assert/strict';

const { cleanRules, describeRules, fitsRules, hasRules, nested, parentChoices, parentOf, plainFolders, readRules, withChildren } = await import('@/lib/smart');

const now = Date.UTC(2026, 11, 18);
const DAY = 86_400_000;
const folder = (id: string, name: string, extra = {}) => ({ id, name, color: '#000', createdAt: 0, modifiedAt: 0, deletedAt: null, ...extra });
const prompt = (extra = {}) => ({
  id: 'p', title: 't', body: 'plain', folderId: 'work', tags: [] as string[], pinned: false, images: [],
  copyCount: 0, createdAt: 0, updatedAt: 0, lastCopiedAt: null as number | null, modifiedAt: 0, deletedAt: null, ...extra,
});
const folders = [folder('work', 'Work'), folder('writing', 'Writing'), folder('mail', 'Mail', { parentId: 'work' }), folder('fav', 'Weekly favourites', { rules: { minCopies: 3 } })];

// The board's example: in Work or Writing, copied 3 or more times in the last 30 days.
const rules = { folders: ['work', 'writing'], minCopies: 3, copiedWithinDays: 30 };
assert.equal(describeRules(rules, folders), 'In Work or Writing, copied 3 or more times in the last month');
assert.ok(fitsRules(prompt({ copyCount: 5, lastCopiedAt: now - 2 * DAY }), rules, now, folders));
assert.ok(!fitsRules(prompt({ copyCount: 2, lastCopiedAt: now - 2 * DAY }), rules, now, folders), 'too few copies');
assert.ok(!fitsRules(prompt({ copyCount: 5, lastCopiedAt: now - 40 * DAY }), rules, now, folders), 'too long ago');
assert.ok(!fitsRules(prompt({ copyCount: 5, lastCopiedAt: now, folderId: 'other' }), rules, now, folders), 'other category');
assert.ok(fitsRules(prompt({ copyCount: 5, lastCopiedAt: now, folderId: 'mail' }), rules, now, folders), 'a sub-category counts as inside');
assert.ok(!fitsRules(prompt({ copyCount: 5, lastCopiedAt: now, folderId: null }), rules, now, folders));

// Tags (any), blanks, and prompts left alone.
assert.ok(fitsRules(prompt({ tags: ['email', 'x'] }), { tags: ['email', 'sales'] }, now));
assert.ok(!fitsRules(prompt({ tags: ['x'] }), { tags: ['email'] }, now));
assert.ok(fitsRules(prompt({ body: 'Hi {{name}}' }), { hasBlanks: true }, now));
assert.ok(!fitsRules(prompt(), { hasBlanks: true }, now));
assert.ok(fitsRules(prompt({ lastCopiedAt: null }), { idleDays: 30 }, now), 'never copied counts as left alone');
assert.ok(fitsRules(prompt({ lastCopiedAt: now - 31 * DAY }), { idleDays: 30 }, now));
assert.ok(!fitsRules(prompt({ lastCopiedAt: now - 3 * DAY }), { idleDays: 30 }, now));
assert.equal(describeRules({ tags: ['email'], idleDays: 30, hasBlanks: true }, folders), 'Tagged #email, not copied for a month, with blanks to fill');
assert.equal(describeRules({ idleDays: 90 }, folders), 'Not copied for 90 days');
assert.equal(describeRules({ copiedWithinDays: 7 }, folders), 'Copied in the last week');
assert.equal(describeRules({ folders: ['gone'] }, folders), 'In a deleted category');
assert.equal(describeRules({}, folders), 'No rules yet');

// Empty rules are dropped, and bad stored rules aren't trusted.
assert.ok(!hasRules({ folders: [], tags: [] }));
assert.deepEqual(cleanRules({ folders: ['a', 'a'], tags: [], minCopies: 0, hasBlanks: false }), { folders: ['a'] });
assert.deepEqual(readRules({ folders: ['a', 5], minCopies: '3', hasBlanks: 'yes', idleDays: 7 }), { folders: ['a'], idleDays: 7 });
assert.equal(readRules(null), undefined);
assert.equal(readRules([1]), undefined);

// Smart categories never take a prompt.
assert.deepEqual(plainFolders(folders).map((f) => f.id), ['work', 'writing', 'mail']);

// Categories inside categories: one level, listed under their parent, and covered by its filter.
assert.deepEqual(nested(folders).map((r) => `${r.depth}:${r.folder.id}`), ['0:work', '1:mail', '0:writing', '0:fav']);
assert.deepEqual([...withChildren(folders, 'work')], ['work', 'mail']);
assert.equal(parentOf(folders[2], folders)?.id, 'work');
assert.equal(parentOf(folder('x', 'X', { parentId: 'gone' }), folders), undefined, 'a deleted parent puts it back at the top');
assert.equal(parentOf(folder('x', 'X', { parentId: 'mail' }), folders), undefined, 'only one level deep');
assert.equal(parentOf(folder('x', 'X', { parentId: 'fav' }), folders), undefined, 'never inside a smart category');
assert.deepEqual(parentChoices(folders[1], folders).map((f) => f.id), ['work'], 'Writing can go inside Work');
assert.deepEqual(parentChoices(folders[0], folders), [], 'Work holds Mail, so it stays at the top');
assert.deepEqual(parentChoices(folders[3], folders), [], 'a smart category stays at the top');
console.log('smart: all cases pass');
