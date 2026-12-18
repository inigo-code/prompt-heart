import assert from 'node:assert/strict';

import { previewText } from '@/lib/format';
import { BLANK_OFF, blankLabel, cleanBlankName, extractBlanks, extractDefaults, extractVariables, fillTemplate, formatBlankDate, parseBlank, plainBlanks, quickDates, writeBlank } from '@/lib/templates';

// Blank names that match built-in object properties behave like any other blank.
assert.equal(fillTemplate('Hi {{constructor}}', {}), 'Hi {{constructor}}');
assert.equal(fillTemplate('Hi {{toString}}', {}), 'Hi {{toString}}');
assert.equal(fillTemplate('Hi {{constructor}}', { constructor: 'there' } as Record<string, string>), 'Hi there');
assert.equal(extractDefaults('{{constructor|friend}}').constructor, 'friend');
assert.equal(fillTemplate('{{constructor|friend}}', extractDefaults('{{constructor|friend}}')), 'friend');

// Defaults fill in, and blanks with neither a value nor a default stay.
assert.equal(fillTemplate('{{a}} {{b|two}} {{c}}', { a: 'one' }), 'one two {{c}}');
assert.equal(fillTemplate('{{b|two}}', { b: '' }), 'two');
assert.deepEqual(extractVariables(fillTemplate('{{a}} {{b|two}}', { b: '' })), ['a']);

// Previews read as plain sentences.
assert.equal(plainBlanks('{{ name }} and {{tone|friendly}} and {{ x | y }}'), '[name] and friendly and y');
assert.equal(plainBlanks('{{tone|}}'), '[tone]');
assert.equal(previewText('## Role\nYou are **kind**.\n\n- first {{item}}\n- second'), 'You are kind. first [item] second');
assert.equal(previewText('## Only a heading'), 'Only a heading');
assert.equal(previewText('See [the docs](https://example.com) and `code`'), 'See the docs and code');
// Smarter blanks: kinds come from the name's last mark, or from two or more options.
assert.deepEqual(parseBlank('platform', 'LinkedIn| Instagram |X'), { name: 'platform', label: 'Platform', kind: 'choice', fallback: 'LinkedIn', options: ['LinkedIn', 'Instagram', 'X'] });
assert.equal(parseBlank('posts #', '5').kind, 'number');
assert.equal(parseBlank('posts #', '5').label, 'Posts');
assert.equal(parseBlank('posts #', '5').fallback, '5');
assert.equal(parseBlank('deadline @').kind, 'date');
assert.equal(parseBlank('deadline @').fallback, '');
assert.equal(parseBlank('call to action ?', 'End with a question | or two.').fallback, 'End with a question | or two.');
assert.equal(parseBlank('tone', 'friendly').kind, 'text');
assert.equal(parseBlank('C#').kind, 'text', 'a mark needs a space before it');
assert.equal(blankLabel('number_of_posts #'), 'Number of posts');

// Choices: the first option is the default; any chosen option fills in.
const choice = 'Write for {{platform|LinkedIn|Instagram|X}}.';
assert.equal(fillTemplate(choice, {}), 'Write for LinkedIn.');
assert.equal(fillTemplate(choice, { platform: 'X' }), 'Write for X.');
assert.equal(extractDefaults(choice).platform, 'LinkedIn');
assert.equal(plainBlanks(choice), 'Write for LinkedIn.');

// Numbers and dates fill like any blank.
assert.equal(fillTemplate('Write {{posts #|5}} posts by {{deadline @}}.', { 'deadline @': 'Friday 18 December' }), 'Write 5 posts by Friday 18 December.');
assert.equal(fillTemplate('By {{deadline @}}.', {}), 'By {{deadline @}}.');
assert.equal(plainBlanks('By {{deadline @}}.'), 'By [deadline].');

// Optional lines: in by default, out when switched off, taking their empty line with them.
const opt = 'Write the post.\n{{call to action ?|End with a clear call to action.}}\nKeep it short.';
assert.equal(fillTemplate(opt, {}), 'Write the post.\nEnd with a clear call to action.\nKeep it short.');
assert.equal(fillTemplate(opt, { 'call to action ?': BLANK_OFF }), 'Write the post.\nKeep it short.');
assert.equal(fillTemplate('Be brief. {{extra ?|Add a joke.}} Thanks.', { 'extra ?': BLANK_OFF }), 'Be brief. Thanks.');
assert.equal(fillTemplate(opt, extractDefaults(opt)), fillTemplate(opt, {}));
assert.deepEqual(extractVariables(fillTemplate(opt, { 'call to action ?': BLANK_OFF })), []);

// Each blank once, in order, keeping its first spelling.
assert.deepEqual(extractBlanks('{{a|x|y}} {{b #}} {{a}}').map((b) => `${b.name}:${b.kind}`), ['a:choice', 'b #:number']);

// Writing blanks from the editor's blank maker.
assert.equal(writeBlank('choice', 'platform', { options: ['LinkedIn', ' Instagram ', 'LinkedIn', ''] }), '{{platform|LinkedIn|Instagram}}');
assert.equal(writeBlank('choice', 'platform', { options: ['Only one'] }), '');
assert.equal(writeBlank('number', 'posts', { fallback: '5' }), '{{posts #|5}}');
assert.equal(writeBlank('number', 'posts', { fallback: 'five' }), '{{posts #}}');
assert.equal(writeBlank('date', 'deadline'), '{{deadline @}}');
assert.equal(writeBlank('optional', 'call to action', { fallback: 'End with {a} question|.' }), '{{call to action ?|End with a question.}}');
assert.equal(writeBlank('optional', 'call to action'), '');
assert.equal(writeBlank('text', '  {tone} '), '{{tone}}');
assert.equal(writeBlank('text', ' # '), '');
assert.equal(cleanBlankName('posts #'), 'posts');
// What the editor writes reads back as the same kind.
for (const k of ['choice', 'number', 'date', 'optional'] as const) {
  const text = writeBlank(k, 'thing', { options: ['a', 'b'], fallback: k === 'number' ? '3' : 'words' });
  assert.equal(extractBlanks(text)[0].kind, k, `${k} round trip`);
}

// Dates read as words, and the quick picks start from today.
const now = new Date(2026, 11, 18); // a Friday
assert.equal(formatBlankDate(new Date(2026, 11, 21), now), 'Monday 21 December');
assert.equal(formatBlankDate(new Date(2027, 0, 4), now), 'Monday 4 January 2027');
assert.deepEqual(quickDates(now).map((q) => `${q.label}=${q.date.getDate()}`), ['Today=18', 'Tomorrow=19', 'Next Monday=21', 'In a week=25', 'End of the month=31']);
assert.equal(quickDates(new Date(2026, 11, 21)).find((q) => q.label === 'Next Monday')!.date.getDate(), 28, 'on a Monday, next Monday is a week on');

// Inside a sentence a blank reads in lower case, but “I” stays a capital.
assert.equal(plainBlanks('To {{what I need}}, by {{Ian or I}}, {{ID}}'), 'To [what I need], by [ian or I], [id]');

console.log('templates: all cases pass');
