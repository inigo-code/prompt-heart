// Tests the prompt packs: their sizes, ids that stay unique, and blanks that all read as a kind the fill sheet knows.
import assert from 'node:assert/strict';

const { PACKS, monthName, packsInOrder } = await import('@/library/packs');
const { extractBlanks, fillTemplate } = await import('@/lib/templates');
const { aiApp } = await import('@/lib/ai');

assert.deepEqual(PACKS.map((p) => [p.id, p.prompts.length]), [
  ['claude-power', 12], ['chatgpt-power', 12], ['gemini-power', 12], ['grok-power', 10], ['perplexity-power', 11], ['any-ai-power', 15],
  ['job-hunt', 12], ['small-shop', 14], ['thesis-season', 11], ['product-photos', 15], ['plan-a-trip', 10]]);
assert.equal(new Set(PACKS.map((p) => p.id)).size, PACKS.length);
for (const pack of PACKS) {
  assert.ok(pack.prompts.length >= 10 && pack.prompts.length <= 15, `${pack.id}: 10 to 15 prompts`);
  assert.equal(new Set(pack.prompts.map((p) => p.id)).size, pack.prompts.length, `${pack.id}: unique ids`);
  assert.match(pack.month, /^\d{4}-(0[1-9]|1[0-2])$/);
  for (const p of pack.prompts) {
    const blanks = extractBlanks(p.body);
    assert.ok(blanks.length > 0, `${pack.id}/${p.id} has a blank to fill`);
    for (const b of blanks) {
      assert.ok(b.label.length > 0 && b.label.length <= 30, `${pack.id}/${p.id}: “${b.label}” reads as a label`);
      if (b.kind === 'choice') assert.ok(b.options.length >= 2);
      if (b.kind === 'number') assert.match(b.fallback, /^\d+$/, `${pack.id}/${p.id}: a number blank starts at a number`);
    }
    // Filling everything leaves no braces behind.
    const filled = fillTemplate(p.body, Object.fromEntries(blanks.map((b) => [b.name, 'x'])));
    assert.ok(!/\{\{|\}\}/.test(filled), `${pack.id}/${p.id}: fills cleanly`);
  }
}
assert.equal(packsInOrder()[0].id, 'job-hunt');
// A power pack names a real AI (or none), never sits among the job packs, and each AI prompt says how to get the best of it.
for (const pack of PACKS.filter((p) => p.power)) {
  assert.ok(!packsInOrder().includes(pack));
  if (!pack.app) continue;
  assert.ok(aiApp(pack.app), `${pack.id}: ${pack.app} is an AI app`);
  for (const p of pack.prompts) assert.ok(p.tip && p.tip.length <= 130, `${pack.id}/${p.id}: a short tip`);
}
assert.equal(monthName('2026-12'), 'December');
console.log('packs: all cases pass');
