import assert from 'node:assert/strict';

const { PAPER, paperFor } = await import('@/lib/paper');

let n = 0;
const eq = (a: unknown, b: unknown, msg: string) => {
  assert.equal(a, b, msg);
  n++;
};

// The folder colours the app offers, and the demo's, each land on a paper of their own family.
eq(paperFor('#F2B84B'), PAPER.butter, 'amber is butter');
eq(paperFor('#5B8DEF'), PAPER.sky, 'blue is sky');
eq(paperFor('#4CB782'), PAPER.lime, 'green is lime, never mint');
eq(paperFor('#E5688A'), PAPER.rose, 'pink is rose');
eq(paperFor('#9B7BE0'), PAPER.lilac, 'violet is lilac');
eq(paperFor('#EE8B4A'), PAPER.coral, 'orange is coral');
eq(paperFor('#3FB6C4'), PAPER.aqua, 'teal is aqua');
eq(paperFor('#8A8F98'), PAPER.stone, 'grey is stone');
// AI apps' own colours.
eq(paperFor('#D97757'), PAPER.coral, 'Claude is coral');
eq(paperFor('#10A37F'), PAPER.aqua, 'ChatGPT is aqua');
eq(paperFor('#4285F4'), PAPER.sky, 'Gemini is sky');
eq(paperFor('#2B2B2B'), PAPER.stone, 'Grok is stone');
// Anything odd is stone rather than a crash.
eq(paperFor('red'), PAPER.stone, 'a colour name is stone');
eq(paperFor(''), PAPER.stone, 'nothing is stone');
assert.ok(!(Object.values(PAPER) as string[]).includes('#7FD8B4'), 'mint is never paper');

console.log(`paper: all ${n} cases pass`);

// Paper sets (Premium): the same family in every set, ink readable on every paper, and back to Playful for nonsense.
{
  const { PAPER_SETS, paper, paperChoices, setPaperSet } = await import('@/lib/paper');
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ink = lum('#111418');
  for (const [name, set] of Object.entries(PAPER_SETS)) {
    for (const [key, color] of Object.entries(set.papers)) {
      const ratio = (lum(color) + 0.05) / (ink + 0.05);
      if (ratio < 4.5) throw new Error(`${name} ${key} ${color}: ink contrast ${ratio.toFixed(2)} is under 4.5`);
    }
  }
  setPaperSet('riso');
  eq(paperFor('#F2B84B'), PAPER_SETS.riso.papers.butter, 'riso amber is riso butter');
  eq(paperFor('#8A8F98'), PAPER_SETS.riso.papers.stone, 'riso grey is riso stone');
  eq(paper('sky'), '#5BA8F5', 'paper() follows the set');
  eq(paperChoices().length, 6, 'six papers to pick by hand');
  setPaperSet('nonsense');
  eq(paperFor('#F2B84B'), PAPER.butter, 'an unknown set is Playful');
  setPaperSet('playful');
}
