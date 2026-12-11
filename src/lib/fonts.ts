// The app's two typefaces, one registered font name per cut (DESIGN.md: Bricolage Grotesque for titles, Figtree for the
// rest). Styles still say { fontFamily: fonts.head, fontWeight: '800' }; AppText turns that into the cut's own name and
// drops the weight. Android measured text with one cut of a multi-weight family and drew it with another, so words
// wrapped onto a hidden second line inside chips ("All" showed as "Al"). With one face per name there is nothing to pick.

export const fonts = { head: 'Bricolage', body: 'Figtree' } as const;

/** The cuts that are loaded, by family. Names are `<family>-<weight>`, with `i` after the weight for italic. */
export const FACES: Record<string, { weights: number[]; italic: number[] }> = {
  [fonts.body]: { weights: [400, 500, 600, 700, 800], italic: [400] },
  [fonts.head]: { weights: [700, 800], italic: [] },
};

const NAMED: Record<string, number> = { normal: 400, bold: 700 };

function weightOf(w: unknown): number {
  if (typeof w === 'number') return w;
  if (typeof w === 'string') return NAMED[w] ?? (Number.parseInt(w, 10) || 400);
  return 400;
}

/** The registered name for a family at a weight: the nearest loaded cut, the heavier one on a tie. */
export function faceName(family: string, weight: unknown = 400, italic = false): string {
  const cuts = FACES[family];
  if (!cuts) return family;
  const want = weightOf(weight);
  if (italic && cuts.italic.length) {
    const w = nearest(cuts.italic, want);
    return `${family}-${w}i`;
  }
  return `${family}-${nearest(cuts.weights, want)}`;
}

function nearest(list: number[], want: number): number {
  return list.reduce((best, w) => {
    const d = Math.abs(w - want);
    const bd = Math.abs(best - want);
    return d < bd || (d === bd && w > best) ? w : best;
  });
}

type FontStyle = { fontFamily?: string; fontWeight?: string | number; fontStyle?: string };

/**
 * Swaps a flattened style's family and weight for the loaded cut's own name. Styles in other families (monospace)
 * pass through. The weight is removed so Android never adds a made-up bold on top of a real one.
 */
export function withFace<T extends FontStyle>(style: T): T {
  const family = style.fontFamily ?? fonts.body;
  if (!FACES[family]) return style;
  const italic = style.fontStyle === 'italic' && FACES[family].italic.length > 0;
  const out = { ...style, fontFamily: faceName(family, style.fontWeight, italic) };
  delete out.fontWeight;
  if (italic) delete out.fontStyle;
  return out;
}
