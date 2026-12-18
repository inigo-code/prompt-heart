// Where each chain is up to while you run it: which step is next and when each was copied. Kept in memory only, so a
// chain starts fresh when the app does (a run is minutes long, and a stale half-run would only confuse).
import { useSyncExternalStore } from 'react';

export type ChainRun = { current: number; copiedAt: (number | null)[] };

const runs = new Map<string, ChainRun>();
const listeners = new Set<() => void>();
const EMPTY: ChainRun = { current: 0, copiedAt: [] };

const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useChainRun(id: string | undefined): ChainRun {
  return useSyncExternalStore(subscribe, () => (id && runs.get(id)) || EMPTY);
}

/** Marks a step copied and moves on to the next one (the last stays open, ticked). */
export function stepCopied(id: string, index: number, count: number, at = Date.now()) {
  const run = runs.get(id) ?? EMPTY;
  const copiedAt = Array.from({ length: count }, (_, i) => (i === index ? at : (run.copiedAt[i] ?? null)));
  runs.set(id, { current: Math.min(index + 1, count - 1), copiedAt });
  emit();
}

export function openStep(id: string, index: number) {
  const run = runs.get(id) ?? EMPTY;
  runs.set(id, { ...run, current: index });
  emit();
}

export function restartChain(id: string) {
  runs.delete(id);
  emit();
}
