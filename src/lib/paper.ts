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

export type PaperKey = keyof typeof PAPER;
export type PaperSet = 'playful' | 'chalk' | 'riso' | 'midnight';

/**
 * Premium: other sets of the same eight papers (the board's I). Each keeps the hue of its Playful twin, so a folder's
 * colour lands on the same family in every set, and every one is light enough for ink. None of them is mint.
 */
export const PAPER_SETS: Record<PaperSet, { label: string; papers: Record<PaperKey, string> }> = {
  playful: { label: 'Playful', papers: PAPER },
  chalk: {
    label: 'Chalk',
    papers: { butter: '#E9E2D0', coral: '#DCC7BC', rose: '#E2CBD0', lilac: '#CBCFDD', sky: '#BFD3D6', aqua: '#C3DAD4', lime: '#CFD8BE', stone: '#DAD7CF' },
  },
  riso: {
    label: 'Riso',
    papers: { butter: '#FFD23F', coral: '#FF6F59', rose: '#FF9EC4', lilac: '#B79CF2', sky: '#5BA8F5', aqua: '#4FC4CF', lime: '#A7D94A', stone: '#CFCAC0' },
  },
  midnight: {
    label: 'Midnight',
    papers: { butter: '#C9B26B', coral: '#B98374', rose: '#B98A9B', lilac: '#9C93C9', sky: '#7FA3C7', aqua: '#7DADA9', lime: '#93B07C', stone: '#A8A69F' },
  },
};

export const isPaperSet = (v: unknown): v is PaperSet => typeof v === 'string' && Object.hasOwn(PAPER_SETS, v);

let active: PaperSet = 'playful';

/** The set every paper comes from. The theme sets it from Settings (Playful without Premium), the widgets likewise. */
export function setPaperSet(set: unknown) {
  active = isPaperSet(set) ? set : 'playful';
}

/** A paper of the set in use, by name. */
export const paper = (key: PaperKey): string => PAPER_SETS[active].papers[key];

/** The papers a card can be put on by hand, in the set in use. */
export const paperChoices = (): { key: PaperKey; color: string }[] =>
  (['butter', 'coral', 'rose', 'lilac', 'sky', 'lime'] as const).map((key) => ({ key, color: paper(key) }));

const PAPER_HUES: [number, PaperKey][] = [
  [45, 'butter'],
  [15, 'coral'],
  [342, 'rose'],
  [257, 'lilac'],
  [211, 'sky'],
  [183, 'aqua'],
  // Lime takes the greens, since mint (their nearest) is never paper.
  [125, 'lime'],
];

/** A folder's colour as card paper: the paper nearest in hue, or stone for greys. Anything unreadable gives stone. */
export function paperFor(color: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return paper('stone');
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (sat < 0.18 || l < 0.12) return paper('stone');
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  let best: PaperKey = 'stone';
  let gap = Infinity;
  for (const [hue, key] of PAPER_HUES) {
    const diff = Math.min(Math.abs(hue - h), 360 - Math.abs(hue - h));
    if (diff < gap) {
      gap = diff;
      best = key;
    }
  }
  return paper(best);
}
