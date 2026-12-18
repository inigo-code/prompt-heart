import { useColorScheme } from 'react-native';

import { setPaperSet } from '@/lib/paper';
import type { PaperSet } from '@/lib/paper';
import { usePremiumState } from '@/lib/premium/usePremium';
import { premiumPreview } from '@/lib/premiumPreview';
import { useSettings } from '@/settings/SettingsProvider';
import type { AccentKey } from '@/settings/SettingsProvider';

// Ink and paper come from the app icon (a mint note on ink). See DESIGN.md for what each token is for.
const INK = '#111418';

const light = {
  dark: false,
  bg: '#F4F3EE',
  card: '#FFFFFF',
  elevated: '#FFFFFF',
  text: INK,
  // Secondary text, 4.5:1 or better on bg, card and chip (WCAG AA).
  textMuted: '#5E6168',
  border: '#E2E0D8',
  accent: '#3DB48A',
  /** The accent as text or a small icon; readable on cards and backgrounds. */
  accentInk: '#18714F',
  accentText: INK,
  accentSoft: '#D9F1E6',
  /** The one main button on a screen (and the + button), and its text. */
  primary: INK,
  primaryText: '#7FD8B4',
  /** A filled blank's marker stroke on plain surfaces, and the text on it. */
  mark: '#BFEBD8',
  markInk: INK,
  chip: '#EAE8E1',
  chipActive: INK,
  chipActiveText: '#FFFFFF',
  danger: '#C23A3A',
  toast: INK,
  toastText: '#FFFFFF',
  overlay: 'rgba(17,20,24,0.4)',
  // Premium (planned, not shown yet): a champagne gold of its own, apart from every accent, so it reads the
  // same whichever accent someone picks. premiumInk is text on premium; premiumSoft is a card wash.
  premium: '#C9A24A',
  premiumInk: '#1A1206',
  premiumSoft: '#F4EAD0',
};

const dark: typeof light = {
  dark: true,
  bg: INK,
  card: '#1C2026',
  elevated: '#23282F',
  text: '#F2F3F4',
  textMuted: '#9AA0A8',
  border: '#2A3038',
  accent: '#7FD8B4',
  accentInk: '#7FD8B4',
  accentText: INK,
  accentSoft: '#22382F',
  primary: '#7FD8B4',
  primaryText: INK,
  mark: '#7FD8B4',
  markInk: INK,
  chip: '#23282F',
  chipActive: '#7FD8B4',
  chipActiveText: INK,
  danger: '#F06A6A',
  toast: '#F2F3F4',
  toastText: INK,
  overlay: 'rgba(0,0,0,0.55)',
  premium: '#E9C97C',
  premiumInk: '#1A1206',
  premiumSoft: '#2A2213',
};

export type Theme = typeof light;

function luminance(hex: string): number | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(((n >> 16) & 255) / 255) + 0.7152 * lin(((n >> 8) & 255) / 255) + 0.0722 * lin((n & 255) / 255);
}

/**
 * A category or app colour as a dot that stays visible on `bg`. A colour too close to the ground
 * (Grok's near-black on a dark card or on the dark selected chip) is swapped for a soft light or dark grey.
 */
export function visibleOn(color: string, bg: string): string {
  const c = luminance(color);
  const b = luminance(bg);
  if (c === null || b === null) return color;
  if ((Math.max(c, b) + 0.05) / (Math.min(c, b) + 0.05) >= 1.6) return color;
  return b < 0.4 ? '#CFCAC2' : '#5A554F';
}

/**
 * The type scale. Every text size in the app is one of these steps; pick the nearest one rather than
 * a new number. (Sizes computed from a component's own size, like avatar initials, stay computed.)
 */
export const font = {
  caption: 13,
  footnote: 14,
  body: 16,
  headline: 18,
  title: 22,
  title2: 26,
  largeTitle: 30,
  /** The big Home title. */
  display: 34,
} as const;

/**
 * The two typefaces, loaded in the root layout. Figtree is the default for all text (AppText sets it), so screens
 * only set fontWeight; titles, card titles and big numbers add `fontFamily: fonts.head` (700 or 800).
 */
export { fonts } from '@/lib/fonts';

/** Elevation, as boxShadow strings in a warm tint that matches the backgrounds. */
export const shadow = {
  subtle: '0 1px 3px rgba(28, 26, 23, 0.12)',
  raised: '0 4px 12px rgba(28, 26, 23, 0.20)',
  floating: '0 6px 16px rgba(28, 26, 23, 0.24)',
} as const;

type AccentSpec = { label: string; light: [string, string, string]; dark: [string, string, string] };

// [accent, text on accent, soft tint] for each scheme.
// Mint is the logo's colour (the card on the app icon) and the default.
// Four soft accents in the family of the logo's mint, each the same by day and at night, with ink on top, so any of
// them sits with the paper colours (2026-12-12; green was too close to mint and violet is the stock AI-app look).
export const ACCENTS: Record<AccentKey, AccentSpec> = {
  mint: { label: 'Mint', light: ['#7FD8B4', INK, '#DDF3EA'], dark: ['#7FD8B4', INK, '#2A3D34'] },
  amber: { label: 'Amber', light: ['#F2B84B', INK, '#F9E8C4'], dark: ['#F2B84B', INK, '#3A2F17'] },
  blue: { label: 'Sky', light: ['#78A6FF', INK, '#DFE9FC'], dark: ['#78A6FF', INK, '#1B2640'] },
  rose: { label: 'Rose', light: ['#F2849F', INK, '#FBE1EA'], dark: ['#F2849F', INK, '#3A1B28'] },
};

// The light-theme accents as text, and for thin lines (switches, bars, borders), each 4.5:1 or better on the light
// backgrounds: the soft fills are too pale on the cream ground for those.
const INK_ON_LIGHT: Record<AccentKey, string> = { mint: '#18714F', amber: '#8F5E00', blue: '#2F5FC4', rose: '#BF3768' };

const built = new Map<string, Theme>();

/**
 * The same look always gives the same object, so a memoised card can tell that nothing changed. The paper set is part
 * of the look: another set gives another object, so cards drawn on paper draw again.
 */
export function buildTheme(isDark: boolean, accent: AccentKey, papers: PaperSet = 'playful'): Theme {
  const key = `${isDark}:${accent}:${papers}`;
  const known = built.get(key);
  if (known) return known;
  const made = makeTheme(isDark, accent);
  built.set(key, made);
  return made;
}

function makeTheme(isDark: boolean, accent: AccentKey): Theme {
  const base = isDark ? dark : light;
  const [a, aText, aSoft] = ACCENTS[accent][isDark ? 'dark' : 'light'];
  const themed = { ...base, accent: a, accentInk: isDark ? a : INK_ON_LIGHT[accent], accentText: aText, accentSoft: aSoft };
  // At night the accent itself is the main button, the chosen chip and the marker; by day they stay ink.
  if (isDark) return { ...themed, primary: a, primaryText: aText, chipActive: a, chipActiveText: aText, mark: a, markInk: aText };
  return { ...themed, primaryText: ACCENTS[accent].dark[0] };
}

export { PAPER, paperFor } from '@/lib/paper';

const onPaper = new WeakMap<Theme, Map<string, Theme>>();

/** The theme for things drawn on paper (a prompt's read view, a coloured card): ink on colour, day or night. */
export function paperTheme(base: Theme, paper: string): Theme {
  let papers = onPaper.get(base);
  if (!papers) onPaper.set(base, (papers = new Map()));
  const known = papers.get(paper);
  if (known) return known;
  const made: Theme = {
    ...base,
    dark: false,
    bg: paper,
    card: 'rgba(255,255,255,0.55)',
    elevated: '#FFFFFF',
    text: INK,
    textMuted: 'rgba(17,20,24,0.7)',
    border: 'rgba(17,20,24,0.12)',
    accentInk: INK,
    accentSoft: 'rgba(255,255,255,0.7)',
    primary: INK,
    primaryText: base.dark ? base.accent : base.primaryText,
    mark: '#FFFFFF',
    markInk: INK,
    chip: 'rgba(255,255,255,0.6)',
    chipActive: INK,
    chipActiveText: '#FFFFFF',
  };
  papers.set(paper, made);
  return made;
}

export function useTheme(): Theme {
  const system = useColorScheme();
  const { settings } = useSettings();
  const isDark = settings.themeMode === 'system' ? system === 'dark' : settings.themeMode === 'dark';
  const { premium } = usePremiumState();
  // Papers are Premium. Without it the choice is kept, and Playful is used until Premium is back.
  const papers = premium || premiumPreview() === 'open' ? settings.papers : 'playful';
  setPaperSet(papers);
  return buildTheme(isDark, settings.accent, papers);
}
