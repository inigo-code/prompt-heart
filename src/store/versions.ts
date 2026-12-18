// Earlier versions of each prompt's text, kept on this device. Pure (no React Native imports), so it's easy to check.

export const MAX_VERSIONS = 25;

/** `name`: given in Compare versions (Premium), like "Before the client call". */
export type Version = { at: number; title: string; body: string; name?: string };
export type History = Record<string, Version[]>;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isVersion = (v: unknown): v is Version =>
  isRecord(v) && typeof v.at === 'number' && typeof v.title === 'string' && typeof v.body === 'string' && (v.name === undefined || typeof v.name === 'string');

/** Reads saved history, skipping anything that isn't in the expected shape. Unreadable data gives an empty history. */
export function parseHistory(raw: string | null): History {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!isRecord(parsed)) return {};
  const out: History = {};
  for (const [id, list] of Object.entries(parsed)) {
    if (Array.isArray(list)) out[id] = list.filter(isVersion);
  }
  return out;
}

/**
 * Adds versions kept while the saved history was still loading to the saved ones, instead of replacing them.
 * Each prompt's list stays newest first, without repeats, and within MAX_VERSIONS.
 */
export function mergeHistory(saved: History, recent: History): History {
  const all = { ...saved };
  for (const [id, versions] of Object.entries(recent)) {
    const seen = new Set<string>();
    all[id] = [...versions, ...(saved[id] ?? [])]
      .filter((v) => {
        const key = `${v.at}\n${v.title}\n${v.body}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => b.at - a.at)
      .slice(0, MAX_VERSIONS);
  }
  return all;
}

/** Gives a version a name, or takes it away with an empty one. The same object comes back when nothing changes. */
export function nameVersion(history: History, promptId: string, at: number, name: string): History {
  const list = history[promptId];
  const i = list?.findIndex((v) => v.at === at) ?? -1;
  if (!list || i < 0) return history;
  const clean = name.replace(/\s+/g, ' ').trim().slice(0, 60);
  if ((list[i].name ?? '') === clean) return history;
  const next = { ...list[i] };
  if (clean) next.name = clean;
  else delete next.name;
  return { ...history, [promptId]: list.map((v, j) => (j === i ? next : v)) };
}

/** Drops the prompts `keep` says no to. Returns the same object when nothing goes, so nothing is saved for nothing. */
export function pruneHistory(history: History, keep: (promptId: string) => boolean): History {
  const ids = Object.keys(history);
  const kept = ids.filter(keep);
  if (kept.length === ids.length) return history;
  return Object.fromEntries(kept.map((id) => [id, history[id]]));
}

/**
 * The most text the saved history may hold. Android can't read back a single saved value much over 2 MB, and one that
 * big would cost you every version; Tamil and other scripts take up to three bytes a letter, hence the margin.
 */
export const MAX_HISTORY_CHARS = 600_000;

const size = (v: Version) => v.title.length + v.body.length + (v.name?.length ?? 0) + 60;

/** Lets the oldest versions go, across all prompts, until the rest fits. Each prompt's newest version goes last. */
export function capHistory(history: History, max = MAX_HISTORY_CHARS): History {
  let total = 0;
  for (const list of Object.values(history)) for (const v of list) total += size(v);
  if (total <= max) return history;
  const all = Object.entries(history).flatMap(([id, list]) => list.map((v, i) => ({ id, v, newest: i === 0 })));
  // Named versions were kept on purpose, so they go after the rest.
  all.sort((a, b) => Number(a.newest) - Number(b.newest) || Number(!!a.v.name) - Number(!!b.v.name) || a.v.at - b.v.at);
  const gone = new Set<Version>();
  for (const { v } of all) {
    if (total <= max) break;
    gone.add(v);
    total -= size(v);
  }
  return Object.fromEntries(Object.entries(history).map(([id, list]) => [id, list.filter((v) => !gone.has(v))]));
}
