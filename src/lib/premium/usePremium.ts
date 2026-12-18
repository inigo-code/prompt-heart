/*
 * Heart Apps Premium: hooks. MASTER COPY in Tools\expo\premium\ (see premium.ts).
 *
 *   const premium = usePremium();             // one line in each Premium extra
 *   const { level, visible } = usePatron();   // the badge
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { getPremiumState, loadPremiumOptions, loadSupportProducts, subscribePremium } from './premium';
import type { PatronLevel, PremiumOption, PremiumState, SupportProduct } from './premium';

/** The whole state, for the Premium and support screens. */
export function usePremiumState(): PremiumState {
  return useSyncExternalStore(subscribePremium, getPremiumState, getPremiumState);
}

/** True when Premium is on. False until the cache is read, so a Premium extra never flashes open. */
export function usePremium(): boolean {
  return useSyncExternalStore(subscribePremium, () => getPremiumState().premium, () => false);
}

export type Patron = {
  /** The highest badge bought, whether or not it's shown. */
  level: PatronLevel | null;
  /** The badge to draw beside this person's own name: null when they have none or switched "Show my badge" off. */
  visible: PatronLevel | null;
  showBadge: boolean;
  chais: number;
};

export function usePatron(): Patron {
  const s = usePremiumState();
  return { level: s.patron, visible: s.showBadge ? s.patron : null, showBadge: s.showBadge, chais: s.chais };
}

type Loaded<T> = { loading: boolean; items: T[]; error: string | null; reload: () => void };

function useLoaded<T>(load: () => Promise<T[]>, available: boolean): Loaded<T> {
  // One answer per round; it's loading while the answer on hand is from an earlier round (no setState in the effect's
  // own body, so no extra render).
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ round: number; items: T[]; error: string | null } | null>(null);
  useEffect(() => {
    if (!available) return;
    let live = true;
    load()
      .then((items) => {
        if (live) setResult({ round, items, error: items.length ? null : "Google Play didn't list the options. Try again in a minute." });
      })
      .catch(() => {
        if (live) setResult({ round, items: [], error: "Couldn't reach Google Play. Check the connection and try again." });
      });
    return () => {
      live = false;
    };
  }, [available, load, round]);
  const reload = useCallback(() => setRound((r) => r + 1), []);
  const loading = available && result?.round !== round;
  return { loading, items: loading ? [] : (result?.items ?? []), error: loading ? null : (result?.error ?? null), reload };
}

/** Monthly, yearly and one-time, with Play's prices and the trial on offer to this person. */
export function usePremiumOptions(): Loaded<PremiumOption> {
  const { available } = usePremiumState();
  return useLoaded(loadPremiumOptions, available);
}

/** The three badge levels and the chai, with Play's prices. */
export function useSupportProducts(): Loaded<SupportProduct> {
  const { available } = usePremiumState();
  return useLoaded(loadSupportProducts, available);
}
