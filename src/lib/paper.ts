// Plain logic (no React Native), so it can be tested on its own. The theme re-exports it.

/**
 * The paper colours a card can be. A folder's colour picks the nearest one (`paperFor`). Paper looks the same by day
 * and by night, and text on it is always ink. Mint is left out on purpose: mint means the app, or you.
 */
export const PAPER = {
  butter: '#F7D774',
  coral: '#F6A488',
  rose: '#F5B5C8',
  lilac: '#CDBDF5',
  sky: '#9DC8F6',
  aqua: '#9FDCDF',
  lime: '#D5EB80',
  stone: '#D9D8D2',
} as const;

const PAPER_HUES: [number, string][] = [
  [45, PAPER.butter],
  [15, PAPER.coral],
  [342, PAPER.rose],
  [257, PAPER.lilac],
  [211, PAPER.sky],
  [183, PAPER.aqua],
  // Lime takes the greens, since mint (their nearest) is never paper.
  [125, PAPER.lime],
];

/** A folder's colour as card paper: the paper nearest in hue, or stone for greys. Anything unreadable gives stone. */
export function paperFor(color: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return PAPER.stone;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (sat < 0.18 || l < 0.12) return PAPER.stone;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  let best: string = PAPER.stone;
  let gap = Infinity;
  for (const [hue, paper] of PAPER_HUES) {
    const diff = Math.min(Math.abs(hue - h), 360 - Math.abs(hue - h));
    if (diff < gap) {
      gap = diff;
      best = paper;
    }
  }
  return best;
}
