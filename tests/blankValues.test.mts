// Tests the memory of what was typed into blanks: the cap, forgetting, and reading saved data.
import assert from 'node:assert/strict';

const { MAX_REMEMBERED_PROMPTS, forgetBlanks, parseBlankMemory, rememberBlanks } = await import('@/lib/blankValues');

// Remembering adds and replaces, and copies the values so later edits to the sheet's object can't leak in.
const typed = { topic: 'cats' };
let memory = rememberBlanks({}, 'a', typed, 1);
typed.topic = 'dogs';
assert.deepEqual(memory, { a: { at: 1, values: { topic: 'cats' } } });
memory = rememberBlanks(memory, 'a', { topic: 'birds' }, 2);
assert.deepEqual(memory.a, { at: 2, values: { topic: 'birds' } });

// Past the cap, the least recently used prompts go first.
let many = {};
for (let i = 0; i < MAX_REMEMBERED_PROMPTS; i++) many = rememberBlanks(many, `p${i}`, { x: String(i) }, 1000 + i);
many = rememberBlanks(many, 'p0', { x: 'again' }, 5000); // p0 is used again, so p1 is now the oldest
many = rememberBlanks(many, 'new', { x: 'n' }, 6000);
assert.equal(Object.keys(many).length, MAX_REMEMBERED_PROMPTS);
assert.ok('p0' in many && 'new' in many, 'recently used prompts stay');
assert.ok(!('p1' in many), 'the oldest prompt is dropped');

// Forgetting keeps what `keep` allows, and returns the same object when nothing changes.
const three = { a: { at: 1, values: {} }, b: { at: 2, values: {} }, 'library:x': { at: 3, values: {} } };
assert.equal(forgetBlanks(three, () => true), three);
assert.deepEqual(Object.keys(forgetBlanks(three, (id) => id !== 'b')), ['a', 'library:x']);
assert.deepEqual(forgetBlanks(three, () => false), {});

// Saved data in the wrong shape is skipped rather than breaking the fill-in sheet.
assert.deepEqual(parseBlankMemory(null), {});
assert.deepEqual(parseBlankMemory('not json'), {});
assert.deepEqual(parseBlankMemory('[1,2]'), {});
assert.deepEqual(
  parseBlankMemory(JSON.stringify({ ok: { at: 5, values: { a: 'x', n: 3 } }, noTime: { values: {} }, bad: 'x' })),
  { ok: { at: 5, values: { a: 'x' } } },
);
// Blank names like "constructor" are ordinary keys.
assert.equal(parseBlankMemory(JSON.stringify({ p: { at: 1, values: { constructor: 'hi' } } })).p.values.constructor, 'hi');
// Answer sets (Premium): saved by name, newest first, replaced by name, and kept when values are remembered.
{
  const { saveAnswerSet, removeAnswerSet, nameForAnswers, MAX_ANSWER_SETS } = await import('@/lib/blankValues');
  let m = saveAnswerSet({}, 'p', { name: 'LinkedIn, founders', values: { platform: 'LinkedIn' } }, 10);
  m = saveAnswerSet(m, 'p', { name: 'Instagram, café', values: { platform: 'Instagram' } }, 11);
  assert.deepEqual(m.p.sets!.map((s) => s.name), ['Instagram, café', 'LinkedIn, founders']);
  m = saveAnswerSet(m, 'p', { name: ' linkedin, FOUNDERS ', values: { platform: 'X' } }, 12);
  assert.deepEqual(m.p.sets!.map((s) => s.values.platform), ['X', 'Instagram'], 'same name replaces');
  assert.equal(saveAnswerSet(m, 'p', { name: '  ', values: {} }, 13), m, 'no name, no change');
  m = rememberBlanks(m, 'p', { platform: 'Threads' }, 14);
  assert.equal(m.p.sets!.length, 2, 'remembering values keeps the sets');
  assert.equal(m.p.values.platform, 'Threads');
  assert.equal(removeAnswerSet(m, 'p', 'nope'), m);
  m = removeAnswerSet(removeAnswerSet(m, 'p', 'Instagram, café'), 'p', 'linkedin, founders');
  assert.equal(m.p.sets, undefined);
  let full = {};
  for (let i = 0; i < MAX_ANSWER_SETS + 3; i++) full = saveAnswerSet(full, 'p', { name: `set ${i}`, values: {} }, i);
  assert.equal((full as Record<string, { sets: unknown[] }>).p.sets.length, MAX_ANSWER_SETS);
  // Sets survive the read back, and bad ones are skipped.
  const back = parseBlankMemory(JSON.stringify({ p: { at: 1, values: {}, sets: [{ name: 'a', values: { x: 'y', n: 1 } }, { name: 2 }, 'bad'] } }));
  assert.deepEqual(back.p.sets, [{ name: 'a', values: { x: 'y' } }]);
  // A prompt with saved sets is let go last when the cap is reached.
  let many: Record<string, { at: number; values: Record<string, string>; sets?: { name: string; values: Record<string, string> }[] }> = { kept: { at: 0, values: {}, sets: [{ name: 'a', values: {} }] } };
  for (let i = 1; i <= 200; i++) many[`p${i}`] = { at: i, values: {} };
  many = rememberBlanks(many, 'new', {}, 999);
  assert.ok('kept' in many && !('p1' in many));
  // Names come from the first two short answers.
  assert.equal(nameForAnswers(['platform', 'audience', 'n'], { platform: 'LinkedIn', audience: 'founders', n: '5' }), 'LinkedIn, founders');
  assert.equal(nameForAnswers(['a', 'b'], { a: 'off!', b: 'x'.repeat(30) }, 'off!'), 'My answers');
  assert.equal(nameForAnswers(['n', 'platform'], { n: '5', platform: 'LinkedIn' }), 'LinkedIn, 5', 'words before numbers');
}
console.log('blank values: all cases pass');
