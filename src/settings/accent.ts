export type AccentKey = 'mint' | 'amber' | 'blue' | 'rose';

export const ACCENT_KEYS: readonly AccentKey[] = ['mint', 'amber', 'blue', 'rose'];

/**
 * Moves an old saved accent to one that still exists, once per change: the old amber default became mint (version 2),
 * and green and violet, which were dropped, became mint (version 3). Amber picked after version 2 stays amber.
 */
export function withMintAccent<T extends { accent?: string; accentVersion?: number }>(saved: T): T & { accent: AccentKey; accentVersion: number } {
  const version = saved.accentVersion ?? 1;
  if (version >= 3 && (ACCENT_KEYS as readonly string[]).includes(saved.accent ?? '')) return saved as T & { accent: AccentKey; accentVersion: number };
  let accent = saved.accent;
  if (version < 2 && (accent === 'amber' || !accent)) accent = 'mint';
  if (!accent || !(ACCENT_KEYS as readonly string[]).includes(accent)) accent = 'mint';
  return { ...saved, accent: accent as AccentKey, accentVersion: Math.max(version, 3) };
}
