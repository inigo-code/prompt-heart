// Tests prompt chains: the joined text older phones see, reading steps back, and turning a prompt into steps.
import assert from 'node:assert/strict';

const { chainSteps, isChain, joinSteps, readSteps, stepSummary, stepsFrom } = await import('@/lib/chain');

const steps = [
  { title: 'Find the angle', body: 'Give me five angles on {{topic}}.', note: 'Pick the boldest' },
  { title: 'Write the outline', body: 'Using the angle you picked, outline a post for {{audience}} in {{sections #|4}} sections.' },
  { title: 'Cut a third', body: '' },
];
const body = joinSteps(steps);
assert.equal(
  body,
  '**1. Find the angle**\nGive me five angles on {{topic}}.\n\n**2. Write the outline**\nUsing the angle you picked, outline a post for {{audience}} in {{sections #|4}} sections.\n\n**3. Cut a third**',
);
assert.ok(isChain({ body, steps }));
assert.deepEqual(chainSteps({ body, steps }), steps);
assert.equal(chainSteps({ body: body + ' edited elsewhere', steps }), null, 'text changed on an older phone wins');
assert.equal(chainSteps({ body, steps: null }), null);
assert.equal(chainSteps({ body: 'x' }), null);

// Read back from storage or sync, skipping anything odd.
assert.deepEqual(readSteps([{ title: 'a', body: 'b', note: ' ' }, { title: 1 }, 'x', { title: 'c', body: 'd', note: 'n' }]), [
  { title: 'a', body: 'b' },
  { title: 'c', body: 'd', note: 'n' },
]);
assert.equal(readSteps('nope'), null);
assert.equal(readSteps([]), null);

// Turning a prompt into steps: its own numbered headings, then paragraphs, then one step.
assert.deepEqual(stepsFrom('t', joinSteps(steps)).map((s) => s.title), ['Find the angle', 'Write the outline', 'Cut a third']);
assert.equal(stepsFrom('t', joinSteps(steps))[1].body, steps[1].body);
assert.deepEqual(
  stepsFrom('t', 'Step 1: Research\nFind sources.\nStep 2: Draft\nWrite it.').map((s) => [s.title, s.body]),
  [['Research', 'Find sources.'], ['Draft', 'Write it.']],
);
assert.deepEqual(stepsFrom('Plan', 'First do this thing now please.\n\nThen do that.').map((s) => s.title), ['First do this thing now…', 'Then do that.']);
assert.deepEqual(stepsFrom('Plan', 'Just one paragraph.'), [{ title: 'Plan', body: 'Just one paragraph.' }]);

// A closed step's subtitle: its note, else the start of its text with blanks as plain words.
assert.equal(stepSummary(steps[0]), 'Pick the boldest');
assert.equal(stepSummary(steps[1]).startsWith('Using the angle you picked, outline a post for audience in'), true);
assert.equal(stepSummary({ title: 'x', body: 'Give {{posts #|5}} ideas' }), 'Give posts ideas');
console.log('chain: all cases pass');
