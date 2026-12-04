import { useColorScheme } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import type { AccentKey } from '@/settings/SettingsProvider';

const light = {
  dark: false,
  bg: '#F6F4EF',
  card: '#FFFFFF',
  elevated: '#FFFFFF',
  text: '#1C1A17',
  // Secondary text, 4.5:1 or better on bg, card and chip (WCAG AA).
  textMuted: '#6B655F',
  border: '#E5E0D7',
  accent: '#3DB48A',
  /** The accent as text or a small icon; readable on cards and backgrounds. */
  accentInk: '#18714F',
  accentText: '#1C1A17',
  accentSoft: '#D9F1E6',
  chip: '#ECE8E0',
  chipActive: '#1C1A17',
  chipActiveText: '#FFFFFF',
  danger: '#C23A3A',
  toast: '#1C1A17',
  toastText: '#FFFFFF',
  overlay: 'rgba(0,0,0,0.35)',
  // Premium (planned, not shown yet): a champagne gold of its own, apart from every accent, so it reads the
  // same whichever accent someone picks. premiumInk is text on premium; premiumSoft is a card wash.
  premium: '#C9A24A',
  premiumInk: '#1A1206',
  premiumSoft: '#F4EAD0',
};

const dark: typeof light = {
  dark: true,
  bg: '#121110',
  card: '#1C1B19',
  elevated: '#232220',
  text: '#F2EFEA',
  textMuted: '#9C968E',
  border: '#2D2A26',
  accent: '#7FD8B4',
  accentInk: '#7FD8B4',
  accentText: '#111418',
  accentSoft: '#2A3D34',
  chip: '#272522',
  chipActive: '#F2EFEA',
  chipActiveText: '#121110',
  danger: '#F06A6A',
  toast: '#F2EFEA',
  toastText: '#121110',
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
} as const;

/** Elevation, as boxShadow strings in a warm tint that matches the backgrounds. */
export const shadow = {
  subtle: '0 1px 3px rgba(28, 26, 23, 0.12)',
  raised: '0 4px 12px rgba(28, 26, 23, 0.20)',
  floating: '0 6px 16px rgba(28, 26, 23, 0.24)',
} as const;

type AccentSpec = { label: string; light: [string, string, string]; dark: [string, string, string] };

// [accent, text on accent, soft tint] for each scheme.
// Mint is the logo's colour (the card on the app icon) and the default.
export const ACCENTS: Record<AccentKey, AccentSpec> = {
  mint: { label: 'Mint', light: ['#3DB48A', '#1C1A17', '#D9F1E6'], dark: ['#7FD8B4', '#111418', '#2A3D34'] },
  amber: { label: 'Amber', light: ['#D99A1E', '#1C1A17', '#F7E7C4'], dark: ['#F2B84B', '#121110', '#3A2F17'] },
  blue: { label: 'Blue', light: ['#3467D6', '#FFFFFF', '#DCE6FA'], dark: ['#7AA2FF', '#0E1424', '#1B2640'] },
  green: { label: 'Green', light: ['#1F7F52', '#FFFFFF', '#D5EFE2'], dark: ['#52C98F', '#0C1A13', '#163327'] },
  rose: { label: 'Rose', light: ['#C93D70', '#FFFFFF', '#F7DCE6'], dark: ['#F27CA5', '#22101A', '#3A1B28'] },
  violet: { label: 'Violet', light: ['#6E52D9', '#FFFFFF', '#E5DFFA'], dark: ['#A693FF', '#16112B', '#29224A'] },
};

// The light-theme accents as text, each 4.5:1 or better on the light backgrounds. Mint, amber, green and rose are too
// pale on the cream ground at their fill colour.
const INK_ON_LIGHT: Record<AccentKey, string> = { mint: '#18714F', amber: '#8F5E00', blue: '#3467D6', green: '#1E7A50', rose: '#BF3768', violet: '#6E52D9' };

export function buildTheme(isDark: boolean, accent: AccentKey): Theme {
  const base = isDark ? dark : light;
  const [a, aText, aSoft] = ACCENTS[accent][isDark ? 'dark' : 'light'];
  return { ...base, accent: a, accentInk: isDark ? a : INK_ON_LIGHT[accent], accentText: aText, accentSoft: aSoft };
}

export function useTheme(): Theme {
  const system = useColorScheme();
  const { settings } = useSettings();
  const isDark = settings.themeMode === 'system' ? system === 'dark' : settings.themeMode === 'dark';
  return buildTheme(isDark, settings.accent);
}
